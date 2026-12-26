import { PchipSpline, clamp, lerp, smoothstep } from './math';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SurfaceFrame {
  position: Vec3;
  normal: Vec3;
  tangentX: Vec3;
  tangentY: Vec3;
}

export interface BoneDef {
  name: string;
  parentIndex: number;
  worldPos: Vec3;
  localPos: Vec3;
}

export interface MantaGeometryData {
  positions: Float32Array;
  normals: Float32Array;
  /** Per-vertex (u, cos(phi), sin(phi)) used by the seamless Silk shader */
  bodyCoords: Float32Array;
  indices: Uint16Array;
  skinIndices: Uint16Array;
  skinWeights: Float32Array;
  bones: BoneDef[];
  wingBoneCount: number;
  tailBoneCount: number;
  eyeLeft: SurfaceFrame;
  eyeRight: SurfaceFrame;
  smilePoints: Vec3[];
  bounds: {
    min: Vec3;
    max: Vec3;
    wingspan: number;
    length: number;
  };
}

// Planar texture coordinate mapping bounds (shared by texture.ts & shaders.ts)
export const MANTA_TEX_BOUNDS = {
  xMin: -2.55,
  xMax: 2.55,
  zMin: -3.02,
  zMax: 1.15,
} as const;

export const WING_BONE_COUNT = 6;
export const TAIL_BONE_COUNT = 7;

// Longitudinal anatomical control curves (u in [0, 1] from front nose center to tail tip)
const U_KNOTS = [
  0.0, 0.025, 0.06, 0.105, 0.16, 0.22, 0.275, 0.31, 0.36, 0.44, 0.525, 0.575,
  0.625, 0.675, 0.78, 0.9, 0.975, 1.0,
];

// Half-span along +-X: rounded twin-brow head -> wide swept soft wings -> cute scalloped pelvic lobes -> slender tail
const HALF_SPAN_VALS = [
  0.0, 0.34, 0.58, 0.84, 1.38, 1.98, 2.34, 2.38, 1.98, 1.18, 0.54, 0.62, 0.25,
  0.112, 0.068, 0.034, 0.013, 0.0,
];

// Centerline Z (strictly decreasing from front +0.94 to tail tip -2.90)
const Z_CENTER_VALS = [
  0.94, 0.925, 0.86, 0.73, 0.52, 0.28, 0.05, -0.09, -0.29, -0.59, -0.87, -1.01,
  -1.15, -1.32, -1.84, -2.44, -2.81, -2.9,
];

// Wing outer-edge Z (strictly decreasing, giving the swept diamond-crescent wing silhouette)
const Z_EDGE_VALS = [
  0.94, 0.915, 0.82, 0.63, 0.35, 0.14, 0.02, -0.08, -0.22, -0.5, -0.81, -0.99,
  -1.13, -1.32, -1.84, -2.44, -2.81, -2.9,
];

// Dorsal (top) thickness along centerline
const DORSAL_H_VALS = [
  0.0, 0.175, 0.275, 0.345, 0.365, 0.345, 0.305, 0.275, 0.235, 0.185, 0.14,
  0.125, 0.11, 0.098, 0.062, 0.032, 0.012, 0.0,
];

// Ventral (belly) thickness along centerline
const VENTRAL_H_VALS = [
  0.0, 0.155, 0.255, 0.315, 0.335, 0.315, 0.275, 0.245, 0.205, 0.155, 0.12,
  0.105, 0.098, 0.092, 0.058, 0.03, 0.011, 0.0,
];

// Natural spine vertical camber (gentle soft arch + graceful upward tail sweep)
const Y_SPINE_VALS = [
  -0.02, -0.01, 0.015, 0.03, 0.025, 0.01, -0.01, -0.025, -0.045, -0.065, -0.08,
  -0.088, -0.098, -0.115, -0.135, -0.085, 0.025, 0.075,
];

const halfSpanSpline = new PchipSpline(U_KNOTS, HALF_SPAN_VALS);
const zCenterSpline = new PchipSpline(U_KNOTS, Z_CENTER_VALS);
const zEdgeSpline = new PchipSpline(U_KNOTS, Z_EDGE_VALS);
const dorsalHSpline = new PchipSpline(U_KNOTS, DORSAL_H_VALS);
const ventralHSpline = new PchipSpline(U_KNOTS, VENTRAL_H_VALS);
const ySpineSpline = new PchipSpline(U_KNOTS, Y_SPINE_VALS);

/**
 * Evaluates a point on the watertight manta ray surface in bind pose.
 * u in [0, 1] (front nose to tail tip), phi in [0, 2*PI).
 */
export function evaluateMantaSurface(u: number, phi: number): Vec3 {
  const uc = clamp(u, 0, 1);
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const a = Math.abs(c);

  const span = halfSpanSpline.eval(uc);
  const zC = zCenterSpline.eval(uc);
  const zE = zEdgeSpline.eval(uc);
  const dH = dorsalHSpline.eval(uc);
  const vH = ventralHSpline.eval(uc);
  const ySpine = ySpineSpline.eval(uc);

  // Subtle horizontal X coordinate
  const x = c * span;

  // Smooth Z sweep from centerline to wing edge
  let z = lerp(zC, zE, Math.pow(a, 1.45));

  // Wing thickness taper: plump torso center smoothly thins into soft rounded wings
  const absX = Math.abs(x);
  const isTail = smoothstep(0.61, 0.69, uc);
  const wingThin = lerp(
    1.0 - 0.64 * smoothstep(0.42, 1.85, absX) - 0.14 * smoothstep(1.65, 2.35, absX),
    1.0,
    isTail,
  );

  // Pelvic fin softness (thinner cute scallop lobes around u=0.53..0.62 outside |x|>0.18)
  const pelvicZone =
    smoothstep(0.51, 0.56, uc) * (1.0 - smoothstep(0.60, 0.65, uc));
  const pelvicThin = 1.0 - 0.42 * pelvicZone * smoothstep(0.16, 0.45, absX);

  // Cross-section vertical profile: fuller rounded dome on top, soft pillowy belly below
  const sAbs = Math.abs(s);
  const roundedS = Math.sign(s) * Math.pow(sAbs, 0.86);
  const baseH = s >= 0 ? dH : vH;
  let y = ySpine + roundedS * baseH * wingThin * pelvicThin;

  // Graceful soft upward wingtip curl (matching the cute soaring manta silhouette)
  const wingZone = (1.0 - smoothstep(0.46, 0.58, uc)) * smoothstep(0.05, 0.14, uc);
  const midDip = -0.045 * Math.sin(clamp((absX - 0.4) / 1.1, 0, 1) * Math.PI);
  const tipCurl = 0.44 * Math.pow(smoothstep(0.85, 2.38, absX), 1.85);
  y += (midDip + tipCurl) * wingZone;

  // Slight backward-upward flare right at the curled wingtips
  const extremeTip = Math.pow(smoothstep(1.75, 2.38, absX), 2.0) * wingZone;
  z += 0.04 * extremeTip;

  // Twin cute rounded head / brow bumps right above the eyes with a gentle center valley
  const headMask = smoothstep(-0.22, 0.48, s) * (1.0 - smoothstep(0.18, 0.34, uc));
  const dxL = (x + 0.25) / 0.27;
  const dxR = (x - 0.25) / 0.27;
  const dzHead = (z - 0.68) / 0.34;
  const bumpL = Math.exp(-(dxL * dxL + dzHead * dzHead));
  const bumpR = Math.exp(-(dxR * dxR + dzHead * dzHead));
  const browBumps = (bumpL + bumpR) * headMask;

  // Gentle shallow dip between the two bumps at x = 0
  const dxMid = x / 0.16;
  const dzMid = (z - 0.72) / 0.28;
  const centerValley = Math.exp(-(dxMid * dxMid + dzMid * dzMid)) * headMask;

  y += 0.088 * browBumps - 0.022 * centerValley;
  z += 0.048 * browBumps - 0.012 * centerValley;

  // Slightly fuller cute cheek puff on lower front face
  const cheekMask = smoothstep(0.25, -0.45, s) * (1.0 - smoothstep(0.14, 0.24, uc));
  const dzCheek = (z - 0.76) / 0.22;
  const cheekPuff =
    (Math.exp(-(((x + 0.34) / 0.18) ** 2 + dzCheek * dzCheek)) +
      Math.exp(-(((x - 0.34) / 0.18) ** 2 + dzCheek * dzCheek))) *
    cheekMask;
  z += 0.032 * cheekPuff;
  y -= 0.015 * cheekPuff;

  return { x, y, z };
}

/**
 * Computes an orthonormal frame (position, outward normal, tangentX, tangentY)
 * on the sculpted manta surface using finite differences.
 */
export function evaluateSurfaceFrame(u: number, phi: number): SurfaceFrame {
  const epsU = 0.0015;
  const epsP = 0.004;
  const p = evaluateMantaSurface(u, phi);
  const pu1 = evaluateMantaSurface(clamp(u + epsU, 0, 1), phi);
  const pu0 = evaluateMantaSurface(clamp(u - epsU, 0, 1), phi);
  const pp1 = evaluateMantaSurface(u, phi + epsP);
  const pp0 = evaluateMantaSurface(u, phi - epsP);

  const du = { x: pu1.x - pu0.x, y: pu1.y - pu0.y, z: pu1.z - pu0.z };
  const dp = { x: pp1.x - pp0.x, y: pp1.y - pp0.y, z: pp1.z - pp0.z };

  // Outward normal is cross(du, dp)
  const nx = du.y * dp.z - du.z * dp.y;
  const ny = du.z * dp.x - du.x * dp.z;
  const nz = du.x * dp.y - du.y * dp.x;
  const nLen = Math.hypot(nx, ny, nz) || 1;
  const normal = { x: nx / nLen, y: ny / nLen, z: nz / nLen };

  // Build stable local tangentX (roughly +X) and tangentY (roughly +Y)
  const up = { x: 0, y: 1, z: 0 };
  let tx = up.y * normal.z - up.z * normal.y;
  let ty = up.z * normal.x - up.x * normal.z;
  let tz = up.x * normal.y - up.y * normal.x;
  let tLen = Math.hypot(tx, ty, tz);
  if (tLen < 1e-5) {
    tx = 1;
    ty = 0;
    tz = 0;
    tLen = 1;
  }
  const tangentX = { x: tx / tLen, y: ty / tLen, z: tz / tLen };
  const tangentY = {
    x: normal.y * tangentX.z - normal.z * tangentX.y,
    y: normal.z * tangentX.x - normal.x * tangentX.z,
    z: normal.x * tangentX.y - normal.y * tangentX.x,
  };

  return { position: p, normal, tangentX, tangentY };
}

/**
 * Generates non-uniform longitudinal ring parameters concentrating detail
 * around the cute front face, wingtips, pelvic fins, and tapering tail.
 */
function buildLongitudinalSamples(ringCount: number): number[] {
  const us: number[] = [];
  for (let i = 0; i <= ringCount; i++) {
    const t = i / ringCount;
    // Slight front-face refinement via gentle power curve near u=0
    let u: number;
    if (t < 0.25) {
      // Front face & head bumps: dense sampling in [0, 0.14]
      const s = t / 0.25;
      u = 0.14 * (0.28 * s + 0.72 * s * s);
    } else if (t < 0.78) {
      // Wings & pelvic fins: [0.14, 0.66]
      const s = (t - 0.25) / 0.53;
      u = 0.14 + 0.52 * s;
    } else {
      // Tail: [0.66, 1.0]
      const s = (t - 0.78) / 0.22;
      u = 0.66 + 0.34 * s;
    }
    us.push(clamp(u, 0, 1));
  }
  us[0] = 0;
  us[ringCount] = 1;
  return us;
}

/**
 * Builds the procedural bone hierarchy:
 * 0: Body
 * 1..6: Wing_L_0..Wing_L_5
 * 7..12: Wing_R_0..Wing_R_5
 * 13..19: Tail_0..Tail_6
 */
function buildSkeletonDefs(): BoneDef[] {
  const bones: BoneDef[] = [];

  const addBone = (name: string, parentIndex: number, worldPos: Vec3) => {
    const parentPos =
      parentIndex >= 0 ? bones[parentIndex].worldPos : { x: 0, y: 0, z: 0 };
    bones.push({
      name,
      parentIndex,
      worldPos,
      localPos: {
        x: worldPos.x - parentPos.x,
        y: worldPos.y - parentPos.y,
        z: worldPos.z - parentPos.z,
      },
    });
  };

  // Root body bone
  addBone('Body', -1, { x: 0, y: 0, z: 0 });

  // Wing bone chains along left (-X) and right (+X) wings following the curled tip spine
  const wingXs = [0.46, 0.82, 1.2, 1.58, 1.96, 2.3];
  for (const [side, prefix] of [
    [-1, 'Wing_L_'],
    [1, 'Wing_R_'],
  ] as const) {
    let parent = 0;
    for (let k = 0; k < WING_BONE_COUNT; k++) {
      const absX = wingXs[k];
      const frac = k / (WING_BONE_COUNT - 1);
      const midDip =
        -0.045 * Math.sin(clamp((absX - 0.4) / 1.1, 0, 1) * Math.PI);
      const tipCurl = 0.44 * Math.pow(smoothstep(0.85, 2.38, absX), 1.85);
      const y = -0.015 + midDip + tipCurl;
      const z = lerp(0.18, -0.06, Math.pow(frac, 0.85));
      addBone(`${prefix}${k}`, parent, { x: side * absX, y, z });
      parent = bones.length - 1;
    }
  }

  // Tail bone chain along centerline from tail root to tip
  const tailUs = [0.64, 0.7, 0.76, 0.82, 0.88, 0.94, 0.99];
  let tailParent = 0;
  for (let k = 0; k < TAIL_BONE_COUNT; k++) {
    const u = tailUs[k];
    const z = zCenterSpline.eval(u);
    const y = ySpineSpline.eval(u);
    addBone(`Tail_${k}`, tailParent, { x: 0, y, z });
    tailParent = bones.length - 1;
  }

  return bones;
}

/**
 * Assigns smooth, normalized 4-bone skin weights for a bind-pose vertex.
 */
function computeSkinWeights(
  pos: Vec3,
  u: number,
  bones: BoneDef[],
): { indices: [number, number, number, number]; weights: [number, number, number, number] } {
  const numBones = bones.length;
  const raw = new Float32Array(numBones);

  const absX = Math.abs(pos.x);
  // Tail influence ramps cleanly in from u=0.58 to u=0.68
  const tailBlend = smoothstep(0.58, 0.68, u);
  // Wing influence ramps cleanly in from |x|=0.30 to |x|=0.72 (excluded in tail)
  const wingBlend = smoothstep(0.28, 0.74, absX) * (1.0 - smoothstep(0.52, 0.64, u));

  // Body holds whatever isn't claimed by wings or tail
  const bodyWeight = Math.max(0, 1.0 - wingBlend - tailBlend);
  raw[0] = bodyWeight;

  // Wing chain weights (Gaussian kernel across the 6 wing bones)
  if (wingBlend > 1e-5) {
    const baseIdx = pos.x < 0 ? 1 : 1 + WING_BONE_COUNT;
    const tWing = clamp((absX - 0.46) / (2.3 - 0.46), 0, 1);
    const f = tWing * (WING_BONE_COUNT - 1);
    let wSum = 0;
    const tmp = new Float32Array(WING_BONE_COUNT);
    for (let k = 0; k < WING_BONE_COUNT; k++) {
      const d = (f - k) / 0.88;
      const w = Math.exp(-d * d);
      tmp[k] = w;
      wSum += w;
    }
    for (let k = 0; k < WING_BONE_COUNT; k++) {
      raw[baseIdx + k] = (wingBlend * tmp[k]) / wSum;
    }
  }

  // Tail chain weights (Gaussian kernel across the 7 tail bones)
  if (tailBlend > 1e-5) {
    const baseIdx = 1 + 2 * WING_BONE_COUNT;
    const tTail = clamp((u - 0.64) / (0.99 - 0.64), 0, 1);
    const f = tTail * (TAIL_BONE_COUNT - 1);
    let wSum = 0;
    const tmp = new Float32Array(TAIL_BONE_COUNT);
    for (let k = 0; k < TAIL_BONE_COUNT; k++) {
      const d = (f - k) / 0.85;
      const w = Math.exp(-d * d);
      tmp[k] = w;
      wSum += w;
    }
    for (let k = 0; k < TAIL_BONE_COUNT; k++) {
      raw[baseIdx + k] = (tailBlend * tmp[k]) / wSum;
    }
  }

  // Pick top 4 bone influences and normalize to sum = 1.0
  const ranked: Array<{ idx: number; w: number }> = [];
  for (let i = 0; i < numBones; i++) {
    if (raw[i] > 1e-6) ranked.push({ idx: i, w: raw[i] });
  }
  ranked.sort((a, b) => b.w - a.w);
  const top = ranked.slice(0, 4);
  if (top.length === 0) top.push({ idx: 0, w: 1 });

  let sum = 0;
  for (const item of top) sum += item.w;

  const indices: [number, number, number, number] = [0, 0, 0, 0];
  const weights: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < top.length; i++) {
    indices[i] = top[i].idx;
    weights[i] = top[i].w / sum;
  }
  return { indices, weights };
}

/**
 * Builds the complete watertight procedural manta ray BufferGeometry data,
 * skeletal bones, skin weights, and exact facial feature anchors.
 */
export function buildMantaGeometryData(
  ringCount = 96,
  radialSegments = 76,
): MantaGeometryData {
  const us = buildLongitudinalSamples(ringCount);
  const interiorRings = ringCount - 1;
  const vertexCount = 2 + interiorRings * radialSegments;

  const positions = new Float32Array(vertexCount * 3);
  const bodyCoords = new Float32Array(vertexCount * 3);
  const skinIndices = new Uint16Array(vertexCount * 4);
  const skinWeights = new Float32Array(vertexCount * 4);

  const bones = buildSkeletonDefs();

  const min: Vec3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: Vec3 = { x: -Infinity, y: -Infinity, z: -Infinity };

  const writeVertex = (vIdx: number, p: Vec3, u: number, c: number, s: number) => {
    positions[vIdx * 3] = p.x;
    positions[vIdx * 3 + 1] = p.y;
    positions[vIdx * 3 + 2] = p.z;
    bodyCoords[vIdx * 3] = u;
    bodyCoords[vIdx * 3 + 1] = c;
    bodyCoords[vIdx * 3 + 2] = s;

    if (p.x < min.x) min.x = p.x;
    if (p.y < min.y) min.y = p.y;
    if (p.z < min.z) min.z = p.z;
    if (p.x > max.x) max.x = p.x;
    if (p.y > max.y) max.y = p.y;
    if (p.z > max.z) max.z = p.z;

    const sw = computeSkinWeights(p, u, bones);
    skinIndices[vIdx * 4] = sw.indices[0];
    skinIndices[vIdx * 4 + 1] = sw.indices[1];
    skinIndices[vIdx * 4 + 2] = sw.indices[2];
    skinIndices[vIdx * 4 + 3] = sw.indices[3];
    skinWeights[vIdx * 4] = sw.weights[0];
    skinWeights[vIdx * 4 + 1] = sw.weights[1];
    skinWeights[vIdx * 4 + 2] = sw.weights[2];
    skinWeights[vIdx * 4 + 3] = sw.weights[3];
  };

  // Pole 0: front nose center (u = 0)
  const nosePole = evaluateMantaSurface(0, 0);
  writeVertex(0, nosePole, 0, 0, 0);

  // Interior rings
  for (let r = 1; r < ringCount; r++) {
    const u = us[r];
    for (let j = 0; j < radialSegments; j++) {
      const phi = (j * Math.PI * 2) / radialSegments;
      const p = evaluateMantaSurface(u, phi);
      const vIdx = 1 + (r - 1) * radialSegments + j;
      writeVertex(vIdx, p, u, Math.cos(phi), Math.sin(phi));
    }
  }

  // Pole 1: tail tip (u = 1)
  const tailPoleIdx = vertexCount - 1;
  const tailPole = evaluateMantaSurface(1, 0);
  writeVertex(tailPoleIdx, tailPole, 1, 0, 0);

  // Build watertight closed triangle indices with outward winding
  const triangleCount =
    radialSegments + // nose fan
    (interiorRings - 1) * radialSegments * 2 + // body strips
    radialSegments; // tail fan
  const indices = new Uint16Array(triangleCount * 3);
  let ptr = 0;

  // Nose fan: (0, ring1[j], ring1[j+1]) -> outward +Z
  for (let j = 0; j < radialSegments; j++) {
    const jNext = (j + 1) % radialSegments;
    indices[ptr++] = 0;
    indices[ptr++] = 1 + j;
    indices[ptr++] = 1 + jNext;
  }

  // Interior ring strips
  for (let r = 0; r < interiorRings - 1; r++) {
    const row0 = 1 + r * radialSegments;
    const row1 = 1 + (r + 1) * radialSegments;
    for (let j = 0; j < radialSegments; j++) {
      const jNext = (j + 1) % radialSegments;
      const i00 = row0 + j;
      const i01 = row0 + jNext;
      const i10 = row1 + j;
      const i11 = row1 + jNext;

      indices[ptr++] = i00;
      indices[ptr++] = i10;
      indices[ptr++] = i11;

      indices[ptr++] = i00;
      indices[ptr++] = i11;
      indices[ptr++] = i01;
    }
  }

  // Tail fan: (lastRing[j], tailPole, lastRing[j+1]) -> outward -Z
  const lastRow = 1 + (interiorRings - 1) * radialSegments;
  for (let j = 0; j < radialSegments; j++) {
    const jNext = (j + 1) % radialSegments;
    indices[ptr++] = lastRow + j;
    indices[ptr++] = tailPoleIdx;
    indices[ptr++] = lastRow + jNext;
  }

  // Compute area-weighted smooth vertex normals
  const normals = new Float32Array(vertexCount * 3);
  for (let t = 0; t < triangleCount; t++) {
    const i0 = indices[t * 3];
    const i1 = indices[t * 3 + 1];
    const i2 = indices[t * 3 + 2];

    const ax = positions[i0 * 3];
    const ay = positions[i0 * 3 + 1];
    const az = positions[i0 * 3 + 2];
    const abx = positions[i1 * 3] - ax;
    const aby = positions[i1 * 3 + 1] - ay;
    const abz = positions[i1 * 3 + 2] - az;
    const acx = positions[i2 * 3] - ax;
    const acy = positions[i2 * 3 + 1] - ay;
    const acz = positions[i2 * 3 + 2] - az;

    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;

    normals[i0 * 3] += nx;
    normals[i0 * 3 + 1] += ny;
    normals[i0 * 3 + 2] += nz;
    normals[i1 * 3] += nx;
    normals[i1 * 3 + 1] += ny;
    normals[i1 * 3 + 2] += nz;
    normals[i2 * 3] += nx;
    normals[i2 * 3 + 1] += ny;
    normals[i2 * 3 + 2] += nz;
  }

  for (let i = 0; i < vertexCount; i++) {
    const nx = normals[i * 3];
    const ny = normals[i * 3 + 1];
    const nz = normals[i * 3 + 2];
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[i * 3] = nx / len;
    normals[i * 3 + 1] = ny / len;
    normals[i * 3 + 2] = nz / len;
  }

  // Exact surface-fitted facial anchor frames:
  // Eyes sit on the plump front face just under the twin brow bumps
  const eyeU = 0.044;
  const eyePhiRight = 0.275 * Math.PI; // +X, +Y front face
  const eyePhiLeft = Math.PI - eyePhiRight; // -X, +Y front face
  const eyeRight = evaluateSurfaceFrame(eyeU, eyePhiRight);
  const eyeLeft = evaluateSurfaceFrame(eyeU, eyePhiLeft);

  // Tiny cute U-shaped smile centered below the eyes on the periwinkle front face
  const smilePoints: Vec3[] = [];
  const smileSamples = 13;
  for (let i = 0; i < smileSamples; i++) {
    const t = -1 + (2 * i) / (smileSamples - 1); // -1 .. +1
    // Gentle happy U-curve projected flush onto the sculpted front face
    const uSmile = 0.017 + 0.009 * (1 - t * t);
    const phiSmile = -Math.PI * 0.5 + t * 0.42;
    const frame = evaluateSurfaceFrame(uSmile, phiSmile);
    smilePoints.push({
      x: frame.position.x * 0.85,
      y: frame.position.y - 0.012 * (1 - t * t),
      z: frame.position.z + frame.normal.z * 0.007,
    });
  }

  return {
    positions,
    normals,
    bodyCoords,
    indices,
    skinIndices,
    skinWeights,
    bones,
    wingBoneCount: WING_BONE_COUNT,
    tailBoneCount: TAIL_BONE_COUNT,
    eyeLeft,
    eyeRight,
    smilePoints,
    bounds: {
      min,
      max,
      wingspan: max.x - min.x,
      length: max.z - min.z,
    },
  };
}
