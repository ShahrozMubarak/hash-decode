import * as THREE from 'three';
import { attachSmoothOutlineNormals, lerp, smoothstep } from './math';

/**
 * Evaluates the iconic 6-sided faceted cowl cross-section contour (pentagonal-hexagonal
 * peaked hood silhouette matching the Reaper Bot reference artwork).
 * theta = 0 is top peak (+Y), proceeding clockwise around the face opening.
 */
function evalHoodContour(angle: number): [number, number] {
  // 6 key vertices of the stylized faceted chibi hood opening (in normalized local XY):
  // Broad sculpted dome peak, wide faceted temples, softer chibi jaw & gentler chin
  const pts: Array<[number, number]> = [
    [0.0, 1.04], // top peak
    [0.94, 0.36], // upper-right faceted temple
    [0.80, -0.54], // lower-right jaw bevel
    [0.0, -0.82], // gentler rounded chin center
    [-0.80, -0.54], // lower-left jaw bevel
    [-0.94, 0.36], // upper-left faceted temple
  ];

  // Map angle [0, 2*PI) cleanly around the 6 edges with soft corner rounding
  const a = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const seg = (a / (Math.PI * 2)) * 6;
  const idx = Math.floor(seg) % 6;
  const tRaw = seg - Math.floor(seg);

  const pPrev = pts[(idx + 5) % 6];
  const p0 = pts[idx];
  const p1 = pts[(idx + 1) % 6];
  const p2 = pts[(idx + 2) % 6];

  // Smooth corner bevels so the hood has bold sculpted planes without harsh spikes
  const bevel = 0.22;
  if (tRaw < bevel) {
    const k = (tRaw / bevel) * 0.5 + 0.5;
    const midA: [number, number] = [
      lerp(pPrev[0], p0[0], 1 - bevel),
      lerp(pPrev[1], p0[1], 1 - bevel),
    ];
    const midB: [number, number] = [
      lerp(p0[0], p1[0], bevel),
      lerp(p0[1], p1[1], bevel),
    ];
    const u = k;
    const x =
      (1 - u) * (1 - u) * midA[0] +
      2 * (1 - u) * u * p0[0] +
      u * u * midB[0];
    const y =
      (1 - u) * (1 - u) * midA[1] +
      2 * (1 - u) * u * p0[1] +
      u * u * midB[1];
    return [x, y];
  }
  if (tRaw > 1 - bevel) {
    const k = ((tRaw - (1 - bevel)) / bevel) * 0.5;
    const midA: [number, number] = [
      lerp(p0[0], p1[0], 1 - bevel),
      lerp(p0[1], p1[1], 1 - bevel),
    ];
    const midB: [number, number] = [
      lerp(p1[0], p2[0], bevel),
      lerp(p1[1], p2[1], bevel),
    ];
    const u = k;
    const x =
      (1 - u) * (1 - u) * midA[0] +
      2 * (1 - u) * u * p1[0] +
      u * u * midB[0];
    const y =
      (1 - u) * (1 - u) * midA[1] +
      2 * (1 - u) * u * p1[1] +
      u * u * midB[1];
    return [x, y];
  }

  return [lerp(p0[0], p1[0], tRaw), lerp(p0[1], p1[1], tRaw)];
}

/**
 * Builds the big faceted chibi reaper hood as a single thick-walled lofted shell
 * (inner face recess -> crisp thick faceted front rim -> broad angled outer dome -> smooth rounded back cowl).
 * Uses semi-faceted shading with smooth averaged outline normals so dark outlines stay crisp and unbroken.
 */
export function buildFacetedHoodGeometry(): THREE.BufferGeometry {
  // Longitudinal profile rings:
  // [scaleXY, zPos, yOffset, topPushZ]
  const rings: Array<[number, number, number, number]> = [
    [0.64, 0.22, -0.02, 0.0], // 0: deep inner cavity border
    [0.75, 0.50, -0.02, 0.04], // 1: inner hood lip
    [0.85, 0.62, 0.0, 0.14], // 2: crisp front bevel rim (top brow overhangs forward)
    [0.95, 0.54, 0.04, 0.15], // 3: outer front hood ridge
    [1.07, 0.20, 0.09, 0.07], // 4: widest sculptural faceted cowl dome
    [1.04, -0.22, 0.09, -0.03], // 5: upper back crown
    [0.86, -0.56, 0.04, -0.08], // 6: back taper
    [0.54, -0.78, -0.02, -0.07], // 7: rounded rear hood gather
    [0.20, -0.88, -0.06, -0.05], // 8: soft rear cap ring
    [0.001, -0.90, -0.07, -0.04], // 9: closed rear hood apex
  ];

  // 24 radial segments around the 6-sided silhouette = crisp flat planes + beveled corners!
  const radialSegs = 24;
  const ringCount = rings.length;
  const vertCount = ringCount * radialSegs;

  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  for (let r = 0; r < ringCount; r++) {
    const [scaleXY, zBase, yOff, topPushZ] = rings[r];
    for (let j = 0; j < radialSegs; j++) {
      const angle = (j / radialSegs) * Math.PI * 2;
      const [cx, cy] = evalHoodContour(angle);
      const topFactor = smoothstep(-0.2, 0.95, cy);
      // Slight dramatic cowl overhang at the top peak
      const x = cx * scaleXY * 0.72;
      const y = cy * scaleXY * 0.72 + yOff;
      const z = zBase + topPushZ * topFactor - Math.abs(cx) * 0.05 * (r >= 2 && r <= 4 ? 1 : 0);

      const idx = r * radialSegs + j;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = j / radialSegs;
      uvs[idx * 2 + 1] = r / (ringCount - 1);
    }
  }

  const indices: number[] = [];
  for (let r = 0; r < ringCount - 1; r++) {
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a = r * radialSegs + j;
      const b = r * radialSegs + jNext;
      const c = (r + 1) * radialSegs + j;
      const d = (r + 1) * radialSegs + jNext;
      // Outward winding from inner lip -> front rim -> outer back
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const indexed = new THREE.BufferGeometry();
  indexed.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  indexed.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  indexed.setIndex(indices);
  indexed.computeVertexNormals();

  // Blend slightly toward faceted face normals by converting to non-indexed and mixing 55% flat + 45% smooth
  // so the bold sculptural hood planes catch the toon bands cleanly just like the artwork!
  const nonIndexed = indexed.toNonIndexed();
  const smoothNorm = nonIndexed.attributes.normal.array.slice();
  nonIndexed.computeVertexNormals(); // flat per-triangle normals
  const flatNorm = nonIndexed.attributes.normal;
  for (let i = 0; i < flatNorm.count; i++) {
    const nx = lerp(smoothNorm[i * 3], flatNorm.getX(i), 0.52);
    const ny = lerp(smoothNorm[i * 3 + 1], flatNorm.getY(i), 0.52);
    const nz = lerp(smoothNorm[i * 3 + 2], flatNorm.getZ(i), 0.52);
    const len = Math.hypot(nx, ny, nz) || 1;
    flatNorm.setXYZ(i, nx / len, ny / len, nz / len);
  }
  indexed.dispose();

  attachSmoothOutlineNormals(nonIndexed);
  nonIndexed.computeBoundingBox();
  nonIndexed.computeBoundingSphere();
  return nonIndexed;
}

/**
 * Builds the recessed curved black face screen strictly contoured to the inner 6-sided
 * hood opening so it nests flush inside the cowl cavity with zero protruding corners.
 */
export function buildFaceScreenGeometry(): THREE.BufferGeometry {
  const radialSegs = 36;
  const ringSegs = 10;
  // Vertex 0 is center, followed by ringSegs concentric rings matching evalHoodContour
  const vertCount = 1 + ringSegs * radialSegs;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  // Center vertex
  positions[0] = 0;
  positions[1] = -0.01;
  positions[2] = 0.43;
  uvs[0] = 0.5;
  uvs[1] = 0.5;

  const maxScale = 0.72 * 0.73; // snugly inside inner hood lip (0.75 * 0.72)
  for (let r = 1; r <= ringSegs; r++) {
    const frac = r / ringSegs;
    for (let j = 0; j < radialSegs; j++) {
      const angle = (j / radialSegs) * Math.PI * 2;
      const [cx, cy] = evalHoodContour(angle);
      const x = cx * maxScale * frac;
      const y = cy * maxScale * frac - 0.01;
      // Gentle convex CRT visor bulge tapering back into the deep hood shadow at the rim
      const z = 0.43 - 0.17 * frac * frac;
      const idx = 1 + (r - 1) * radialSegs + j;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      uvs[idx * 2] = 0.5 + cx * frac * 0.48;
      uvs[idx * 2 + 1] = 0.5 + cy * frac * 0.44;
    }
  }

  const indices: number[] = [];
  // Center fan (angle goes clockwise in XY so (0, jNext, j) faces +Z)
  for (let j = 0; j < radialSegs; j++) {
    const jNext = (j + 1) % radialSegs;
    indices.push(0, 1 + jNext, 1 + j);
  }
  // Concentric rings
  for (let r = 1; r < ringSegs; r++) {
    const rowA = 1 + (r - 1) * radialSegs;
    const rowB = 1 + r * radialSegs;
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a = rowA + j;
      const b = rowA + jNext;
      const c = rowB + j;
      const d = rowB + jNext;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds one tall oval glowing green eye plate curved slightly to sit flush on the face screen.
 */
export function buildEyePlateGeometry(): THREE.BufferGeometry {
  const radialSegs = 28;
  const geo = new THREE.CircleGeometry(1, radialSegs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) * 0.145;
    const y = pos.getY(i) * 0.305;
    // Slight convex curve matching the face screen
    const z = 0.015 * (1 - (x / 0.16) ** 2 - (y / 0.34) ** 2);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a floating torn ragged cloak shell (outer flowing cape OR inner darker tattered tunic).
 * No legs underneath — ends in an expressive jagged, sawtooth-torn hem with sculpted cloth folds
 * and stores `aHemWeight` (0 at collar -> 1 at tattered tips) ready for Stage 2 cloth rippling.
 */
export function buildTornCloakGeometry(options: {
  inner?: boolean;
}): THREE.BufferGeometry {
  const isInner = Boolean(options.inner);
  const radialSegs = isInner ? 44 : 64;
  const heightSegs = isInner ? 14 : 20;

  const vertCount = (heightSegs + 1) * radialSegs;
  const positions = new Float32Array(vertCount * 3);
  const hemWeights = new Float32Array(vertCount);
  const uvs = new Float32Array(vertCount * 2);

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 = neck/shoulders, 1 = torn bottom hem
    for (let ix = 0; ix < radialSegs; ix++) {
      const theta = (ix / radialSegs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Dramatic wind-swept flare toward viewer's left (-X) and slightly back (-Z), matching reference art!
      const leftSweepBias = smoothstep(0.0, 1.0, -cosT * 0.5 + 0.5);

      // Jagged torn sawtooth tatters along the lower hem (clean bold notches, no stray pin needles)
      const tatterRaw =
        Math.sin(theta * (isInner ? 6 : 8) + 0.4) * 0.56 +
        Math.sin(theta * (isInner ? 11 : 14) - 1.1) * 0.28 +
        Math.cos(theta * (isInner ? 15 : 18) + 2.2) * 0.16;
      const tatterNotch = Math.sign(tatterRaw) * Math.pow(Math.abs(tatterRaw), 0.78);
      const tatterAmp = isInner ? 0.13 : 0.19;

      const baseLength = isInner ? 0.92 : 1.10;
      const extraTailSweep = isInner ? 0.06 : 0.22 * leftSweepBias;
      const totalDrop = baseLength + extraTailSweep + tatterNotch * tatterAmp;

      // Cloth vertical position from neck collar (y = 0.08) down to torn hem
      const y = 0.08 - v * totalDrop;

      // Sculpted draped vertical pleats/folds deepening toward the hem
      const foldCount = isInner ? 6 : 8;
      const folds =
        Math.sin(theta * foldCount + 0.3) * (isInner ? 0.032 : 0.058) * Math.pow(v, 1.25) +
        Math.cos(theta * (foldCount * 2 - 1) - 0.8) * (isInner ? 0.015 : 0.025) * Math.pow(v, 1.5);

      // Flared cone radius: snug at collar, sweeping wide and billowing at bottom
      const rCollar = isInner ? 0.28 : 0.36;
      const rHem = isInner ? 0.46 : 0.74;
      const flare = Math.pow(v, 1.18);
      let r = lerp(rCollar, rHem, flare) + folds;

      // Extra dramatic flowing cape flutter toward -X (viewer's left) just like the illustration!
      const capeTail = !isInner ? 0.48 * Math.pow(v, 1.65) * Math.pow(leftSweepBias, 1.8) : 0;
      r += capeTail;

      // Slightly narrower front-to-back depth so chibi silhouette reads crisp & readable
      let x = cosT * r;
      let z = sinT * r * (isInner ? 0.78 : 0.82);

      // Gentle graceful wind-swept drift toward -X & -Z near the bottom
      x -= (isInner ? 0.06 : 0.18) * Math.pow(v, 1.55);
      z -= (isInner ? 0.04 : 0.11) * Math.pow(v, 1.45);

      // Slight V-shaped parting on the lower front of the outer cloak revealing the shadowy inner tunic
      if (!isInner && sinT > 0.45 && v > 0.45) {
        const frontPart = smoothstep(0.45, 0.92, sinT) * smoothstep(0.45, 1.0, v);
        z += 0.04 * frontPart;
      }

      const idx = iy * radialSegs + ix;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      hemWeights[idx] = Math.pow(v, 1.35);
      uvs[idx * 2] = ix / radialSegs;
      uvs[idx * 2 + 1] = v;
    }
  }

  const indices: number[] = [];
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const ixNext = (ix + 1) % radialSegs;
      const a = iy * radialSegs + ix;
      const b = iy * radialSegs + ixNext;
      const c = (iy + 1) * radialSegs + ix;
      const d = (iy + 1) * radialSegs + ixNext;
      // Ensure outward normal (+X at theta=0, +Z at theta=PI/2)
      indices.push(a, d, c);
      indices.push(a, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aHemWeight', new THREE.BufferAttribute(hemWeights, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  attachSmoothOutlineNormals(geo);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds one flared torn chibi sleeve with a ragged cuff.
 */
export function buildTornSleeveGeometry(length = 0.46): THREE.BufferGeometry {
  const radialSegs = 24;
  const lenSegs = 8;
  const vertCount = (lenSegs + 1) * radialSegs;
  const positions = new Float32Array(vertCount * 3);

  for (let il = 0; il <= lenSegs; il++) {
    const t = il / lenSegs;
    for (let ir = 0; ir < radialSegs; ir++) {
      const theta = (ir / radialSegs) * Math.PI * 2;
      const tatter =
        (Math.sin(theta * 5 + 0.6) * 0.55 + Math.cos(theta * 9 - 0.5) * 0.45) *
        0.065 *
        Math.pow(t, 1.6);
      const y = -t * length + tatter;
      const r = lerp(0.11, 0.21, Math.pow(t, 1.15)) + Math.sin(theta * 4) * 0.015 * t;
      const idx = il * radialSegs + ir;
      positions[idx * 3] = Math.cos(theta) * r;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.sin(theta) * r;
    }
  }

  const indices: number[] = [];
  for (let il = 0; il < lenSegs; il++) {
    for (let ir = 0; ir < radialSegs; ir++) {
      const irNext = (ir + 1) % radialSegs;
      const a = il * radialSegs + ir;
      const b = il * radialSegs + irNext;
      const c = (il + 1) * radialSegs + ir;
      const d = (il + 1) * radialSegs + irNext;
      indices.push(a, d, c);
      indices.push(a, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  attachSmoothOutlineNormals(geo);
  return geo;
}

/**
 * Builds the cute small chibi gloved hand (palm + thumb + curled gripping fingers).
 */
export function buildGlovedHandGeometries(): {
  palm: THREE.BufferGeometry;
  fingers: THREE.BufferGeometry[];
} {
  const palm = new THREE.SphereGeometry(0.105, 18, 14);
  palm.scale(1.05, 0.92, 0.88);
  attachSmoothOutlineNormals(palm);

  const fingers: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.CapsuleGeometry(0.028, 0.055, 6, 10);
    attachSmoothOutlineNormals(f);
    fingers.push(f);
  }
  return { palm, fingers };
}

export interface ScytheGeometries {
  shaft: THREE.BufferGeometry;
  blade: THREE.BufferGeometry;
  socket: THREE.BufferGeometry;
  glowChips: THREE.BufferGeometry[];
}

/**
 * Builds the iconic curved scythe with:
 * - Long organically S-curved tapering dark-slate shaft
 * - Faceted angular crescent blade with real notched battle chips on the heel & inner edge
 * - Circular socket collar/rivet
 * - Glowing emerald-green energy chip inlays nestled inside the blade notches & collar!
 */
export function buildScytheGeometries(): ScytheGeometries {
  // 1. Long subtly S-curved tapering scythe shaft (extends from bottom tip y=-1.38 up to blade mount y=+1.32)
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, -1.38, 0.0),
    new THREE.Vector3(0.02, -0.78, 0.02),
    new THREE.Vector3(-0.02, -0.10, 0.03),
    new THREE.Vector3(0.02, 0.58, 0.01),
    new THREE.Vector3(-0.02, 1.15, 0.0),
    new THREE.Vector3(-0.04, 1.32, 0.0),
  ]);

  const tubSegs = 40;
  const radSegs = 12;
  const frames = shaftCurve.computeFrenetFrames(tubSegs, false);
  const sPos = new Float32Array((tubSegs + 1) * radSegs * 3);
  const pt = new THREE.Vector3();
  const nVec = new THREE.Vector3();

  for (let i = 0; i <= tubSegs; i++) {
    const t = i / tubSegs;
    shaftCurve.getPointAt(t, pt);
    // Taper to a cool ragged point at the very bottom, slightly thicker near grip & blade socket
    const radius =
      t < 0.08
        ? lerp(0.008, 0.036, t / 0.08)
        : lerp(0.036, 0.052, smoothstep(0.15, 0.92, t));
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j < radSegs; j++) {
      const a = (j / radSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      nVec.set(
        ca * N.x + sa * B.x,
        ca * N.y + sa * B.y,
        ca * N.z + sa * B.z,
      );
      const idx = i * radSegs + j;
      sPos[idx * 3] = pt.x + nVec.x * radius;
      sPos[idx * 3 + 1] = pt.y + nVec.y * radius;
      sPos[idx * 3 + 2] = pt.z + nVec.z * radius;
    }
  }

  const sIdx: number[] = [];
  for (let i = 0; i < tubSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const jNext = (j + 1) % radSegs;
      const a = i * radSegs + j;
      const b = i * radSegs + jNext;
      const c = (i + 1) * radSegs + j;
      const d = (i + 1) * radSegs + jNext;
      sIdx.push(a, b, d);
      sIdx.push(a, d, c);
    }
  }

  const shaft = new THREE.BufferGeometry();
  shaft.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  shaft.setIndex(sIdx);
  shaft.computeVertexNormals();
  attachSmoothOutlineNormals(shaft);

  // 2. Sleek angular curved crescent scythe blade with carved chips on back heel & inner cutting edge
  const bladeShape = new THREE.Shape();
  // Upper-right chipped heel tip jutting cleanly past the shaft
  bladeShape.moveTo(0.48, 1.36);
  // Crisp angular top spine sweeping up-left to outer corner
  bladeShape.lineTo(0.10, 1.62);
  bladeShape.lineTo(-0.56, 1.24);
  // Long sleek curved crescent outer edge sweeping down to razor point
  bladeShape.quadraticCurveTo(-0.96, 0.62, -0.70, -0.18);
  // Razor scythe tip curling sharply inward
  bladeShape.quadraticCurveTo(-0.62, 0.14, -0.54, 0.44);
  // Concave inner cutting edge climbing up into glowing chip notches
  bladeShape.quadraticCurveTo(-0.45, 0.68, -0.34, 0.88);
  // Chip notch #1 (inner edge)
  bladeShape.lineTo(-0.45, 0.95);
  bladeShape.lineTo(-0.27, 1.01);
  // Chip notch #2
  bladeShape.lineTo(-0.34, 1.08);
  bladeShape.lineTo(-0.14, 1.12);
  // Socket arch sweeping right toward chipped back heel
  bladeShape.lineTo(0.12, 1.20);
  bladeShape.lineTo(0.20, 1.13);
  bladeShape.lineTo(0.26, 1.25);
  bladeShape.lineTo(0.35, 1.21);
  bladeShape.lineTo(0.39, 1.31);
  bladeShape.closePath();

  const blade = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 18,
  });
  blade.translate(0, 0, -0.018);
  blade.computeVertexNormals();
  attachSmoothOutlineNormals(blade);

  // 3. Circular riveted socket collar + raised metallic boss where shaft joins blade
  const socket = new THREE.CylinderGeometry(0.082, 0.082, 0.135, 18);
  socket.rotateX(Math.PI / 2);
  socket.translate(-0.035, 1.20, 0);
  attachSmoothOutlineNormals(socket);

  // 4. Glowing emerald-green energy chip inlays nestled directly into the blade notches & heel!
  const makeChip = (
    pts: Array<[number, number]>,
    depth = 0.056,
  ): THREE.BufferGeometry => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: false,
    });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    return g;
  };

  const glowChips: THREE.BufferGeometry[] = [
    // Glowing chip along inner cutting edge notch
    makeChip([
      [-0.36, 0.89],
      [-0.46, 0.96],
      [-0.29, 1.02],
      [-0.36, 1.09],
      [-0.22, 1.08],
      [-0.27, 0.97],
    ]),
    // Subtle glowing emerald edge energy sliver along lower inner curve
    makeChip(
      [
        [-0.63, 0.18],
        [-0.68, 0.30],
        [-0.59, 0.42],
        [-0.56, 0.30],
      ],
      0.044,
    ),
    // Glowing chipped shards along the right heel edge
    makeChip([
      [0.21, 1.14],
      [0.27, 1.25],
      [0.36, 1.21],
      [0.45, 1.34],
      [0.39, 1.27],
      [0.30, 1.16],
    ]),
    // Small glowing energy fracture accent along upper shaft near collar
    makeChip(
      [
        [-0.01, 0.88],
        [0.045, 0.94],
        [0.02, 1.05],
        [-0.03, 0.96],
      ],
      0.09,
    ),
  ];

  return { shaft, blade, socket, glowChips };
}
