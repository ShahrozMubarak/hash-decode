import * as THREE from 'three';
import { MantaEffects, createMantaEffects } from './effects';
import { MantaPose } from './emotes';
import { FlightSample } from './flight';
import {
  MantaGeometryData,
  SurfaceFrame,
  TAIL_BONE_COUNT,
  WING_BONE_COUNT,
  buildMantaGeometryData,
} from './geometry';
import {
  createGlossyEyeMaterial,
  createMantaBodyMaterial,
  createVelvetInkMaterial,
  createWhiteHighlightMaterial,
} from './shaders';
import { MantaTextures, createMantaTextures } from './texture';

export interface MantaRig {
  root: THREE.Group;
  flightGroup: THREE.Group;
  bodyBone: THREE.Bone;
  skinnedMesh: THREE.SkinnedMesh;
  skeleton: THREE.Skeleton;
  wingLeftBones: THREE.Bone[];
  wingRightBones: THREE.Bone[];
  tailBones: THREE.Bone[];
  eyeLeft: THREE.Group;
  eyeRight: THREE.Group;
  gazeLeft: THREE.Group;
  gazeRight: THREE.Group;
  lidLeft: THREE.Group;
  lidRight: THREE.Group;
  happyLidLeft: THREE.Group;
  happyLidRight: THREE.Group;
  smileMesh: THREE.Mesh;
  effects: MantaEffects;
  data: MantaGeometryData;
  /** Natural resting nose-up hover pitch so face & belly face the viewer warmly */
  baseHoverPitch: number;
  applyPose: (pose: MantaPose) => void;
  applyFlight: (sample: FlightSample) => void;
  setGazeEuler: (pitchX: number, yawY: number) => void;
  dispose: () => void;
}

function buildBasisMatrix(frame: SurfaceFrame): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const xAxis = new THREE.Vector3(
    frame.tangentX.x,
    frame.tangentX.y,
    frame.tangentX.z,
  ).normalize();
  const yAxis = new THREE.Vector3(
    frame.tangentY.x,
    frame.tangentY.y,
    frame.tangentY.z,
  ).normalize();
  const zAxis = new THREE.Vector3(
    frame.normal.x,
    frame.normal.y,
    frame.normal.z,
  ).normalize();
  m.makeBasis(xAxis, yAxis, zAxis);
  return m;
}

function createLidCurveGroup(
  name: string,
  frame: SurfaceFrame,
  quat: THREE.Quaternion,
  happyArc: boolean,
  inkMaterial: THREE.Material,
  geometriesToDispose: THREE.BufferGeometry[],
): THREE.Group {
  const lidGroup = new THREE.Group();
  lidGroup.name = name;
  lidGroup.position.set(frame.position.x, frame.position.y, frame.position.z);
  lidGroup.quaternion.copy(quat);

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const u = -1 + (2 * i) / 10;
    // Standard blink curves softly downward; happy giggle/wink curves joyfully upward (^ ^)!
    const yCurve = happyArc
      ? 0.042 - 0.072 * u * u
      : -0.022 + 0.052 * u * u;
    pts.push(
      new THREE.Vector3(
        0.112 * u,
        yCurve,
        0.036 - 0.016 * u * u,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 20, 0.0185, 10, false);
  geometriesToDispose.push(geo);
  const mesh = new THREE.Mesh(geo, inkMaterial);
  lidGroup.add(mesh);

  const capGeo = new THREE.SphereGeometry(0.0185, 12, 10);
  geometriesToDispose.push(capGeo);
  const capA = new THREE.Mesh(capGeo, inkMaterial);
  capA.position.copy(pts[0]);
  const capB = new THREE.Mesh(capGeo, inkMaterial);
  capB.position.copy(pts[pts.length - 1]);
  lidGroup.add(capA, capB);

  lidGroup.scale.setScalar(0.001);
  return lidGroup;
}

/**
 * Builds one cute glossy manta eye with:
 * - Eye_L/R mount on the sculpted face
 * - Recessed Gaze_L/R pivot (matching octo.py!) holding the glossy black oval dome + twin crisp white catchlights
 * - Subtle bright white sclera crescent rim framing the lower-outer edge of the eye
 * - Both standard resting blink Lid_L/R and cheerful upward-curved HappyLid_L/R (^ ^) for Giggle & Hello wink
 */
function buildEyeAssembly(
  side: 'L' | 'R',
  frame: SurfaceFrame,
  materials: {
    eye: THREE.Material;
    sclera: THREE.Material;
    highlight: THREE.Material;
    ink: THREE.Material;
  },
  geometriesToDispose: THREE.BufferGeometry[],
): {
  eyeGroup: THREE.Group;
  gazePivot: THREE.Group;
  lidGroup: THREE.Group;
  happyLidGroup: THREE.Group;
} {
  const sign = side === 'L' ? -1 : 1;
  const basis = buildBasisMatrix(frame);
  const quat = new THREE.Quaternion().setFromRotationMatrix(basis);

  const eyeGroup = new THREE.Group();
  eyeGroup.name = `Eye_${side}`;
  eyeGroup.position.set(frame.position.x, frame.position.y, frame.position.z);
  eyeGroup.quaternion.copy(quat);

  const scleraGeo = new THREE.SphereGeometry(1, 32, 22);
  scleraGeo.scale(0.122, 0.136, 0.044);
  geometriesToDispose.push(scleraGeo);
  const scleraMesh = new THREE.Mesh(scleraGeo, materials.sclera);
  scleraMesh.position.set(-0.005 * sign, -0.007, 0.003);
  eyeGroup.add(scleraMesh);

  const gazeDepth = 0.22;
  const gazePivot = new THREE.Group();
  gazePivot.name = `Gaze_${side}`;
  gazePivot.position.set(0, 0, -gazeDepth);
  eyeGroup.add(gazePivot);

  const pupilGeo = new THREE.SphereGeometry(1, 36, 24);
  pupilGeo.scale(0.112, 0.125, 0.05);
  geometriesToDispose.push(pupilGeo);
  const pupilMesh = new THREE.Mesh(pupilGeo, materials.eye);
  pupilMesh.position.set(0.003 * sign, 0.003, gazeDepth + 0.012);
  gazePivot.add(pupilMesh);

  const hi1Geo = new THREE.SphereGeometry(1, 20, 14);
  hi1Geo.scale(0.034, 0.037, 0.015);
  geometriesToDispose.push(hi1Geo);
  const hi1 = new THREE.Mesh(hi1Geo, materials.highlight);
  hi1.position.set(-0.029 + 0.003 * sign, 0.046, gazeDepth + 0.058);
  gazePivot.add(hi1);

  const hi2Geo = new THREE.SphereGeometry(1, 14, 10);
  hi2Geo.scale(0.014, 0.014, 0.008);
  geometriesToDispose.push(hi2Geo);
  const hi2 = new THREE.Mesh(hi2Geo, materials.highlight);
  hi2.position.set(0.038 + 0.003 * sign, -0.039, gazeDepth + 0.054);
  gazePivot.add(hi2);

  const lidGroup = createLidCurveGroup(
    `Lid_${side}`,
    frame,
    quat,
    false,
    materials.ink,
    geometriesToDispose,
  );
  const happyLidGroup = createLidCurveGroup(
    `HappyLid_${side}`,
    frame,
    quat,
    true,
    materials.ink,
    geometriesToDispose,
  );

  return { eyeGroup, gazePivot, lidGroup, happyLidGroup };
}

/**
 * Assembles the full procedural Three.js Manta Silk character rig (no GLB, no Python).
 */
export function createMantaRig(maxAnisotropy = 4, textureSize: 512 | 1024 = 1024, palette: 'original' | 'pearl' = 'original'): MantaRig {
  const data = buildMantaGeometryData();
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  // 1. Build BufferGeometry for the single smooth watertight SkinnedMesh
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(data.positions, 3),
  );
  geometry.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
  geometry.setAttribute(
    'aBodyCoord',
    new THREE.BufferAttribute(data.bodyCoords, 3),
  );
  geometry.setAttribute(
    'skinIndex',
    new THREE.Uint16BufferAttribute(data.skinIndices, 4),
  );
  geometry.setAttribute(
    'skinWeight',
    new THREE.Float32BufferAttribute(data.skinWeights, 4),
  );
  geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometriesToDispose.push(geometry);

  // 2. Build Three.js Bone hierarchy & Skeleton
  const threeBones: THREE.Bone[] = data.bones.map((b) => {
    const bone = new THREE.Bone();
    bone.name = b.name;
    bone.position.set(b.localPos.x, b.localPos.y, b.localPos.z);
    return bone;
  });

  for (let i = 0; i < data.bones.length; i++) {
    const parentIdx = data.bones[i].parentIndex;
    if (parentIdx >= 0) {
      threeBones[parentIdx].add(threeBones[i]);
    }
  }

  const bodyBone = threeBones[0];
  const wingLeftBones = threeBones.slice(1, 1 + WING_BONE_COUNT);
  const wingRightBones = threeBones.slice(
    1 + WING_BONE_COUNT,
    1 + 2 * WING_BONE_COUNT,
  );
  const tailBones = threeBones.slice(
    1 + 2 * WING_BONE_COUNT,
    1 + 2 * WING_BONE_COUNT + TAIL_BONE_COUNT,
  );

  // 3. Create procedural textures & Octo-Silk shaders
  const textures: MantaTextures = createMantaTextures(maxAnisotropy, textureSize);
  const bodyMaterial = createMantaBodyMaterial(
    textures.dorsalMap,
    textures.ventralMap,
    palette,
  );
  const eyeMaterial = createGlossyEyeMaterial();
  const scleraMaterial = createWhiteHighlightMaterial(0xf7faff);
  const highlightMaterial = createWhiteHighlightMaterial(0xffffff);
  const inkMaterial = createVelvetInkMaterial();
  materialsToDispose.push(
    bodyMaterial,
    eyeMaterial,
    scleraMaterial,
    highlightMaterial,
    inkMaterial,
  );

  // 4. Create root + decoupled flightGroup + SkinnedMesh
  const root = new THREE.Group();
  root.name = 'Manta';

  const flightGroup = new THREE.Group();
  flightGroup.name = 'MantaFlight';
  root.add(flightGroup);

  const skinnedMesh = new THREE.SkinnedMesh(geometry, bodyMaterial);
  skinnedMesh.name = 'MantaBody';
  skinnedMesh.frustumCulled = false;
  skinnedMesh.add(bodyBone);

  const skeleton = new THREE.Skeleton(threeBones);
  skinnedMesh.bind(skeleton);
  flightGroup.add(skinnedMesh);

  // 5. Attach 3D effects (Think bubbles & Barrel Roll sparkles) to flightGroup
  const effects = createMantaEffects();
  flightGroup.add(effects.group);

  // 6. Build Eyes (Eye_L/R, Gaze_L/R, Lid_L/R, HappyLid_L/R) attached directly to Body bone
  const eyeMats = {
    eye: eyeMaterial,
    sclera: scleraMaterial,
    highlight: highlightMaterial,
    ink: inkMaterial,
  };
  const leftAssembly = buildEyeAssembly(
    'L',
    data.eyeLeft,
    eyeMats,
    geometriesToDispose,
  );
  const rightAssembly = buildEyeAssembly(
    'R',
    data.eyeRight,
    eyeMats,
    geometriesToDispose,
  );

  bodyBone.add(
    leftAssembly.eyeGroup,
    leftAssembly.lidGroup,
    leftAssembly.happyLidGroup,
  );
  bodyBone.add(
    rightAssembly.eyeGroup,
    rightAssembly.lidGroup,
    rightAssembly.happyLidGroup,
  );

  // 7. Build tiny cute dark-navy U-smile tube attached to Body bone
  const smileCurve = new THREE.CatmullRomCurve3(
    data.smilePoints.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
  );
  const smileGeo = new THREE.TubeGeometry(smileCurve, 22, 0.0085, 10, false);
  geometriesToDispose.push(smileGeo);
  const smileMesh = new THREE.Mesh(smileGeo, inkMaterial);
  smileMesh.name = 'Smile';

  const smileCapGeo = new THREE.SphereGeometry(0.0085, 10, 8);
  geometriesToDispose.push(smileCapGeo);
  const sCap0 = new THREE.Mesh(smileCapGeo, inkMaterial);
  sCap0.position.set(
    data.smilePoints[0].x,
    data.smilePoints[0].y,
    data.smilePoints[0].z,
  );
  const lastPt = data.smilePoints[data.smilePoints.length - 1];
  const sCap1 = new THREE.Mesh(smileCapGeo, inkMaterial);
  sCap1.position.set(lastPt.x, lastPt.y, lastPt.z);
  smileMesh.add(sCap0, sCap1);
  bodyBone.add(smileMesh);

  // Hover pose tilts nose gently up (~25 deg)
  const baseHoverPitch = -0.44;
  root.position.set(0, 0.96, 0);

  const applyEyeSide = (
    eye: THREE.Group,
    lid: THREE.Group,
    happyLid: THREE.Group,
    openness: number,
    closed: boolean,
    happy: boolean,
  ) => {
    if (closed) {
      eye.scale.setScalar(0.001);
      lid.scale.setScalar(happy ? 0.001 : 1.0);
      happyLid.scale.setScalar(happy ? 1.0 : 0.001);
    } else {
      eye.scale.set(1.0, Math.max(0.05, openness), 1.0);
      lid.scale.setScalar(0.001);
      happyLid.scale.setScalar(0.001);
    }
  };

  const applyPose = (pose: MantaPose) => {
    bodyBone.position.set(0, pose.rootOffsetY, pose.rootOffsetZ);
    bodyBone.rotation.set(
      baseHoverPitch + pose.bodyRotX,
      pose.bodyRotY,
      pose.bodyRotZ,
      'XYZ',
    );
    bodyBone.scale.set(pose.bodyScaleX, pose.bodyScaleY, pose.bodyScaleZ);

    for (let k = 0; k < WING_BONE_COUNT; k++) {
      const wl = pose.wingLeft[k];
      wingLeftBones[k].rotation.set(wl.x, wl.y, wl.z, 'XYZ');
      const wr = pose.wingRight[k];
      wingRightBones[k].rotation.set(wr.x, wr.y, wr.z, 'XYZ');
    }

    for (let k = 0; k < TAIL_BONE_COUNT; k++) {
      const tb = pose.tail[k];
      tailBones[k].rotation.set(tb.x, tb.y, tb.z, 'XYZ');
    }

    applyEyeSide(
      leftAssembly.eyeGroup,
      leftAssembly.lidGroup,
      leftAssembly.happyLidGroup,
      pose.eyeLeftOpen,
      pose.lidLeftClosed,
      pose.happyLids,
    );
    applyEyeSide(
      rightAssembly.eyeGroup,
      rightAssembly.lidGroup,
      rightAssembly.happyLidGroup,
      pose.eyeRightOpen,
      pose.lidRightClosed,
      pose.happyLids,
    );

    effects.updateThinkBubbles(pose.thinkIntensity, pose.thinkTime);
    effects.updateSparkles(pose.sparkleIntensity, pose.sparkleProgress);
  };

  const applyFlight = (sample: FlightSample) => {
    flightGroup.position.set(sample.offsetX, sample.offsetY, sample.offsetZ);
    flightGroup.rotation.set(sample.rotX, sample.rotY, sample.rotZ, 'YXZ');
    flightGroup.scale.setScalar(sample.scale);
  };

  const setGazeEuler = (pitchX: number, yawY: number) => {
    leftAssembly.gazePivot.rotation.set(pitchX, yawY, 0, 'YXZ');
    rightAssembly.gazePivot.rotation.set(pitchX, yawY, 0, 'YXZ');
  };

  const dispose = () => {
    textures.dispose();
    effects.dispose();
    for (const g of geometriesToDispose) g.dispose();
    for (const m of materialsToDispose) m.dispose();
  };

  return {
    root,
    flightGroup,
    bodyBone,
    skinnedMesh,
    skeleton,
    wingLeftBones,
    wingRightBones,
    tailBones,
    eyeLeft: leftAssembly.eyeGroup,
    eyeRight: rightAssembly.eyeGroup,
    gazeLeft: leftAssembly.gazePivot,
    gazeRight: rightAssembly.gazePivot,
    lidLeft: leftAssembly.lidGroup,
    lidRight: rightAssembly.lidGroup,
    happyLidLeft: leftAssembly.happyLidGroup,
    happyLidRight: rightAssembly.happyLidGroup,
    smileMesh,
    effects,
    data,
    baseHoverPitch,
    applyPose,
    applyFlight,
    setGazeEuler,
    dispose,
  };
}
