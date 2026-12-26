import * as THREE from 'three';
import {
  buildEyePlateGeometry,
  buildFaceScreenGeometry,
  buildFacetedHoodGeometry,
  buildGlovedHandGeometries,
  buildScytheGeometries,
  buildTornCloakGeometry,
  buildTornSleeveGeometry,
} from './geometry';
import {
  createChipGlowMaterial,
  createEyeGlowMaterial,
  createFaceScreenMaterial,
  createFaceScreenTextureMaterial,
  createOutlineMaterial,
  createReaperShadowMaterial,
  createToonMaterial,
} from './shaders';
import type { IdlePose } from './life';
import {
  createNeutralEmoteOverride,
  type EmotePoseOverride,
} from './emotes';

export interface ReaperRigOptions {
  /** Live Stage 2+ scrolling-code CanvasTexture mapped directly onto the curved visor screen. */
  faceTexture?: THREE.Texture;
  palette?: 'original' | 'slateSilver';
}

export interface ReaperRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  hoodPivot: THREE.Group;
  faceScreen: THREE.Mesh;
  eyeLeft: THREE.Mesh;
  eyeRight: THREE.Mesh;
  cloakGroup: THREE.Group;
  outerCloak: THREE.Mesh;
  innerCloak: THREE.Mesh;
  handRightPivot: THREE.Group;
  handLeftPivot: THREE.Group;
  scythePivot: THREE.Group;
  shadowMesh: THREE.Mesh;
  applyIdlePose: (pose: IdlePose, timeSec: number, reducedMotion?: boolean) => void;
  applyPose: (
    pose: IdlePose,
    emote: EmotePoseOverride,
    timeSec: number,
    reducedMotion?: boolean,
  ) => void;
  dispose: () => void;
}

/**
 * Assembles the complete procedural Reaper Bot 3D mascot rig:
 * - Giant 6-sided faceted chibi hood (~50% height)
 * - Recessed pitch-black curved face screen with live scrolling-code canvas eyes
 * - Layered wind-swept torn floating cloak + inner tattered tunic with GPU vertex cloth rippling (no legs)
 * - Two ragged sleeves + cute small gloved hands
 * - Long curved faceted scythe with riveted socket and glowing emerald chips
 * - Stylized 3-band toon shading, crisp dark ink outlines, and emerald rim light
 */
export function buildReaperRig(options: ReaperRigOptions = {}): ReaperRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Shared Stylized Materials ---
  const hoodMat = track(
    createToonMaterial({
      baseColor: 0x2f3d47,
      shadowColor: 0x171f26,
      highlightColor: 0x566977,
      rimColor: 0x4bffa8,
      rimStrength: 0.36,
      rimPower: 3.6,
    }),
  );

  const cloakOuterMat = track(
    createToonMaterial({
      baseColor: 0x28343d,
      shadowColor: 0x121920,
      highlightColor: 0x475966,
      rimColor: 0x42ffa0,
      rimStrength: 0.32,
      rimPower: 3.8,
      side: THREE.DoubleSide,
      rippleAmp: 0.068,
    }),
  );

  const cloakInnerMat = track(
    createToonMaterial({
      baseColor: 0x131a21,
      shadowColor: 0x080c10,
      highlightColor: 0x222e38,
      rimColor: 0x28c77a,
      rimStrength: 0.14,
      rimPower: 4.0,
      side: THREE.DoubleSide,
      rippleAmp: 0.045,
    }),
  );

  const sleeveMat = track(
    createToonMaterial({
      baseColor: 0x28343d,
      shadowColor: 0x121920,
      highlightColor: 0x475966,
      rimColor: 0x42ffa0,
      rimStrength: 0.32,
      rimPower: 3.8,
      side: THREE.DoubleSide,
    }),
  );

  const gloveMat = track(
    createToonMaterial({
      baseColor: 0x202a31,
      shadowColor: 0x0c1116,
      highlightColor: 0x3b4b57,
      rimColor: 0x45ffa3,
      rimStrength: 0.34,
      rimPower: 3.4,
    }),
  );

  const scytheShaftMat = track(
    createToonMaterial({
      baseColor: 0x2a363f,
      shadowColor: 0x13191f,
      highlightColor: 0x4f6372,
      rimColor: 0x4effa6,
      rimStrength: 0.40,
      rimPower: 3.2,
    }),
  );

  const scytheBladeMat = track(
    createToonMaterial({
      baseColor: 0x32404b,
      shadowColor: 0x161f26,
      highlightColor: 0x5d7384,
      rimColor: 0x58ffb0,
      rimStrength: 0.44,
      rimPower: 3.0,
    }),
  );

  // Local hero variant: preserve original geometry, rig and default emerald materials.
  if (options.palette === 'slateSilver') {
    // These custom shader uniforms are output directly, so use explicit RGB channels.
    const tone = (mat: THREE.ShaderMaterial, base: number, shadow: number, hi: number) => {
      const raw = (key: string, hex: number) => {
        (mat.uniforms[key].value as THREE.Color).setRGB((hex >> 16 & 255)/255, (hex >> 8 & 255)/255, (hex & 255)/255);
      };
      raw('uBaseColor', base); raw('uShadowColor', shadow); raw('uHighlightColor', hi);
      raw('uRimColor', 0xc9d7e0); mat.uniforms.uRimStrength.value = .075;
      mat.uniforms.uAmbientColor.value.set(.012,.015,.018);
    };
    tone(hoodMat, 0xb8c0c8, 0x68747e, 0xdce2e8);
    tone(cloakOuterMat, 0x89939d, 0x4c5863, 0xc1c9d1);
    tone(cloakInnerMat, 0x343b43, 0x171d24, 0x5b666f);
    tone(sleeveMat, 0x939da6, 0x505c66, 0xcbd2d8);
    tone(gloveMat, 0x343b43, 0x171d24, 0x65717b);
    tone(scytheShaftMat, 0x525d67, 0x343b43, 0x8c98a1);
    tone(scytheBladeMat, 0xb8c0c8, 0x63717d, 0xe1e6ec);
  }

  const outlineThickMat = track(createOutlineMaterial(0.021, 0x04070a));
  const outlineMedMat = track(createOutlineMaterial(0.015, 0x04070a));
  const outlineCloakMat = track(createOutlineMaterial(0.015, 0x04070a, 0.068));
  const outlineFineMat = track(createOutlineMaterial(0.012, 0x04070a));

  const faceScreenMat = track(
    options.faceTexture
      ? createFaceScreenTextureMaterial(options.faceTexture)
      : createFaceScreenMaterial(),
  );
  const eyeGlowMat = track(createEyeGlowMaterial());
  const chipGlowMat = track(createChipGlowMaterial(options.palette === 'slateSilver'));
  const shadowMat = track(createReaperShadowMaterial());

  // --- Root Hierarchy ---
  const root = new THREE.Group();
  root.name = 'ReaperBot';

  const bodyBasePos = new THREE.Vector3(0.06, 0.08, 0);
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'BodyGroup';
  bodyGroup.position.copy(bodyBasePos);
  root.add(bodyGroup);

  // --- 1. Faceted Chibi Hood + Face Screen + Tall Green Eyes ---
  const hoodBaseRot = new THREE.Euler(0.04, -0.06, -0.09);
  const hoodPivot = new THREE.Group();
  hoodPivot.name = 'HoodPivot';
  hoodPivot.position.set(0.04, 0.72, 0.02);
  hoodPivot.rotation.copy(hoodBaseRot);
  bodyGroup.add(hoodPivot);

  const hoodGeo = track(buildFacetedHoodGeometry());
  const hoodMesh = new THREE.Mesh(hoodGeo, hoodMat);
  hoodMesh.name = 'FacetedHood';
  hoodPivot.add(hoodMesh);

  const hoodOutline = new THREE.Mesh(hoodGeo, outlineThickMat);
  hoodOutline.name = 'FacetedHoodOutline';
  hoodPivot.add(hoodOutline);

  // Pitch-black recessed face screen (driven by live CanvasTexture when provided)
  const faceScreenGeo = track(buildFaceScreenGeometry());
  const faceScreen = new THREE.Mesh(faceScreenGeo, faceScreenMat);
  faceScreen.name = 'FaceScreen';
  faceScreen.position.set(0, -0.03, 0.02);
  hoodPivot.add(faceScreen);

  // Fallback Stage 1 static oval plates (hidden when live CanvasTexture visor is active)
  const eyeGeo = track(buildEyePlateGeometry());
  const eyeLeft = new THREE.Mesh(eyeGeo, eyeGlowMat);
  eyeLeft.name = 'EyeLeft';
  eyeLeft.position.set(-0.175, 0.01, 0.432);
  eyeLeft.rotation.set(0, -0.14, 0.02);
  eyeLeft.visible = !options.faceTexture;
  hoodPivot.add(eyeLeft);

  const eyeRight = new THREE.Mesh(eyeGeo, eyeGlowMat);
  eyeRight.name = 'EyeRight';
  eyeRight.position.set(0.175, 0.01, 0.432);
  eyeRight.rotation.set(0, 0.14, -0.02);
  eyeRight.visible = !options.faceTexture;
  hoodPivot.add(eyeRight);

  // --- 2. Floating Torn Cloak (Outer Billowing Cape + Darker Inner Tattered Tunic, NO Legs) ---
  const cloakGroup = new THREE.Group();
  cloakGroup.name = 'CloakGroup';
  // Tucked cleanly up under the hood rim so there is zero gap at the neck
  cloakGroup.position.set(0.02, 0.14, 0.0);
  bodyGroup.add(cloakGroup);

  const outerCloakGeo = track(buildTornCloakGeometry({ inner: false }));
  const outerCloak = new THREE.Mesh(outerCloakGeo, cloakOuterMat);
  outerCloak.name = 'OuterTornCloak';
  cloakGroup.add(outerCloak);

  const outerCloakOutline = new THREE.Mesh(outerCloakGeo, outlineCloakMat);
  outerCloakOutline.name = 'OuterTornCloakOutline';
  cloakGroup.add(outerCloakOutline);

  const innerCloakGeo = track(buildTornCloakGeometry({ inner: true }));
  const innerCloak = new THREE.Mesh(innerCloakGeo, cloakInnerMat);
  innerCloak.name = 'InnerTornCloak';
  innerCloak.position.set(0.0, -0.03, -0.01);
  cloakGroup.add(innerCloak);

  // --- 3. Ragged Sleeves + Small Gloved Hands ---
  const sleeveGeo = track(buildTornSleeveGeometry(0.42));
  const handGeos = buildGlovedHandGeometries();
  track(handGeos.palm);
  handGeos.fingers.forEach(track);

  // Viewer's Left (-X) Arm: Reaper's Right Sleeve & Scythe-Gripping Gloved Hand
  const rightSleeveGroup = new THREE.Group();
  rightSleeveGroup.name = 'RightSleeve';
  rightSleeveGroup.position.set(-0.24, -0.03, 0.19);
  rightSleeveGroup.rotation.set(0.56, 0.10, -1.04);
  cloakGroup.add(rightSleeveGroup);

  const rightSleeveMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
  rightSleeveGroup.add(rightSleeveMesh);
  rightSleeveGroup.add(new THREE.Mesh(sleeveGeo, outlineFineMat));

  const handRightBasePos = new THREE.Vector3(-0.56, -0.14, 0.43);
  const handRightBaseRot = new THREE.Euler(0.05, 0.10, 0.38);
  const handRightPivot = new THREE.Group();
  handRightPivot.name = 'HandRightPivot';
  handRightPivot.position.copy(handRightBasePos);
  handRightPivot.rotation.copy(handRightBaseRot);
  bodyGroup.add(handRightPivot);

  const rPalm = new THREE.Mesh(handGeos.palm, gloveMat);
  rPalm.name = 'RightGlovePalm';
  handRightPivot.add(rPalm);
  handRightPivot.add(new THREE.Mesh(handGeos.palm, outlineFineMat));

  // Four curled chibi fingers wrapping cleanly around the scythe shaft
  const fingerOffsets: Array<[number, number, number, number]> = [
    [-0.015, 0.062, 0.068, 0.18],
    [-0.01, 0.022, 0.078, 0.05],
    [-0.01, -0.022, 0.075, -0.05],
    [-0.015, -0.06, 0.062, -0.18],
  ];
  fingerOffsets.forEach(([fx, fy, fz, rz], idx) => {
    const fMesh = new THREE.Mesh(handGeos.fingers[idx], gloveMat);
    fMesh.position.set(fx, fy, fz);
    fMesh.rotation.set(0, 0, Math.PI / 2 + rz);
    handRightPivot.add(fMesh);
    const fOut = new THREE.Mesh(handGeos.fingers[idx], outlineFineMat);
    fOut.position.copy(fMesh.position);
    fOut.rotation.copy(fMesh.rotation);
    handRightPivot.add(fOut);
  });

  // Viewer's Right (+X) Arm: Cute Small Gloved Hand peeking out from right sleeve
  const leftSleeveGroup = new THREE.Group();
  leftSleeveGroup.name = 'LeftSleeve';
  leftSleeveGroup.position.set(0.28, -0.06, 0.06);
  leftSleeveGroup.rotation.set(0.12, -0.08, 0.52);
  cloakGroup.add(leftSleeveGroup);

  const leftSleeveMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
  leftSleeveGroup.add(leftSleeveMesh);
  leftSleeveGroup.add(new THREE.Mesh(sleeveGeo, outlineFineMat));

  const handLeftBasePos = new THREE.Vector3(0.48, -0.34, 0.12);
  const handLeftBaseRot = new THREE.Euler(0.1, -0.25, -0.45);
  const handLeftPivot = new THREE.Group();
  handLeftPivot.name = 'HandLeftPivot';
  handLeftPivot.position.copy(handLeftBasePos);
  handLeftPivot.rotation.copy(handLeftBaseRot);
  handLeftPivot.scale.setScalar(0.76);
  bodyGroup.add(handLeftPivot);

  const lPalm = new THREE.Mesh(handGeos.palm, gloveMat);
  lPalm.name = 'LeftGlovePalm';
  handLeftPivot.add(lPalm);
  handLeftPivot.add(new THREE.Mesh(handGeos.palm, outlineFineMat));

  // --- 4. Curved Faceted Scythe with Glowing Emerald Chips ---
  const scytheBasePos = new THREE.Vector3(-0.55, -0.13, 0.45);
  // Positive X rotation tilts the lower shaft forward (+Z) so it clears the front cloak cleanly!
  const scytheBaseRot = new THREE.Euler(0.11, 0.10, 0.40);
  const scythePivot = new THREE.Group();
  scythePivot.name = 'ScythePivot';
  scythePivot.position.copy(scytheBasePos);
  scythePivot.rotation.copy(scytheBaseRot);
  bodyGroup.add(scythePivot);

  const scytheGeos = buildScytheGeometries();
  track(scytheGeos.shaft);
  track(scytheGeos.blade);
  track(scytheGeos.socket);
  scytheGeos.glowChips.forEach(track);

  const shaftMesh = new THREE.Mesh(scytheGeos.shaft, scytheShaftMat);
  shaftMesh.name = 'ScytheShaft';
  scythePivot.add(shaftMesh);
  scythePivot.add(new THREE.Mesh(scytheGeos.shaft, outlineFineMat));

  const bladeMesh = new THREE.Mesh(scytheGeos.blade, scytheBladeMat);
  bladeMesh.name = 'ScytheBlade';
  scythePivot.add(bladeMesh);
  scythePivot.add(new THREE.Mesh(scytheGeos.blade, outlineMedMat));

  const socketMesh = new THREE.Mesh(scytheGeos.socket, scytheShaftMat);
  socketMesh.name = 'ScytheSocket';
  scythePivot.add(socketMesh);
  scythePivot.add(new THREE.Mesh(scytheGeos.socket, outlineFineMat));

  // Raised center rivet stud on the circular socket collar
  const rivetGeo = track(new THREE.SphereGeometry(0.044, 14, 10));
  rivetGeo.scale(1, 1, 0.55);
  const rivetFront = new THREE.Mesh(rivetGeo, scytheBladeMat);
  rivetFront.name = 'ScytheSocketRivetFront';
  rivetFront.position.set(-0.035, 1.20, 0.068);
  scythePivot.add(rivetFront);
  const rivetBack = new THREE.Mesh(rivetGeo, scytheBladeMat);
  rivetBack.name = 'ScytheSocketRivetBack';
  rivetBack.position.set(-0.035, 1.20, -0.068);
  scythePivot.add(rivetBack);

  scytheGeos.glowChips.forEach((chipGeo, idx) => {
    const chipMesh = new THREE.Mesh(chipGeo, chipGlowMat);
    chipMesh.name = `ScytheGlowChip_${idx}`;
    scythePivot.add(chipMesh);
  });

  // --- 5. Soft Floating Ground Shadow Disc ---
  const shadowGeo = track(new THREE.PlaneGeometry(2.35, 2.35));
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.name = 'ReaperGroundShadow';
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(-0.08, -1.48, -0.05);
  root.add(shadowMesh);

  // --- Stage 2, 3 & 4 Pose Applier (Idle + Additive Emote & Flight Overrides) ---
  const baseOuterRipple = 0.068;
  const baseInnerRipple = 0.045;
  const streamVecOuter = new THREE.Vector3();
  const streamVecInner = new THREE.Vector3();

  const applyPose: ReaperRig['applyPose'] = (
    pose,
    emote,
    timeSec,
    reducedMotion = false,
  ) => {
    // Whole-rig choreography (Soul Fly loops, Glitch Teleport jumps, Portal Slash bursts, Bug Hunt dashes)
    root.visible = emote.rigVisible;
    root.position.set(emote.rootX, emote.rootY, emote.rootZ);
    root.rotation.set(emote.rootRotX, emote.rootRotY, emote.rootRotZ);
    root.scale.setScalar(emote.rootScale);

    bodyGroup.position.set(
      bodyBasePos.x + emote.bodyX,
      bodyBasePos.y + pose.bodyY + emote.bodyY,
      bodyBasePos.z + emote.bodyZ,
    );
    bodyGroup.rotation.set(
      pose.bodyPitch + emote.bodyPitch,
      emote.bodyYaw,
      pose.bodyRoll + emote.bodyRoll,
    );
    bodyGroup.scale.set(emote.bodyScaleX, emote.bodyScaleY, emote.bodyScaleX);

    hoodPivot.position.set(0.04, 0.72 + emote.hoodY, 0.02);
    hoodPivot.rotation.set(
      hoodBaseRot.x + pose.hoodPitch + emote.hoodPitch,
      hoodBaseRot.y + pose.hoodYaw + emote.hoodYaw,
      hoodBaseRot.z + emote.hoodRoll,
    );

    cloakGroup.rotation.set(0, emote.cloakYaw, emote.cloakRoll);

    // Scythe: blend seamlessly between held-in-hand grip and circular full-body Scythe Spin orbit!
    const heldX = scytheBasePos.x + emote.scytheX;
    const heldY = scytheBasePos.y + pose.scytheBobY + emote.scytheY;
    const heldZ = scytheBasePos.z + emote.scytheZ;
    const heldRx = scytheBaseRot.x + pose.scytheSwayX + emote.scytheRotX;
    const heldRy = scytheBaseRot.y + emote.scytheRotY;
    const heldRz = scytheBaseRot.z + pose.scytheSwayZ + emote.scytheRotZ;

    if (emote.scytheOrbitMix > 0.001) {
      const m = emote.scytheOrbitMix;
      const ang = emote.scytheOrbitAngle;
      const rad = emote.scytheOrbitRadius;
      const orbX = Math.cos(ang) * rad;
      const orbY = 0.24 + Math.sin(ang * 2) * 0.14;
      const orbZ = Math.sin(ang) * rad;
      const orbRx = 1.42; // tilt blade horizontally around the sweeping orbit ring
      const orbRy = -ang + Math.PI * 0.5;
      const orbRz = ang * 1.5;

      scythePivot.position.set(
        heldX + (orbX - heldX) * m,
        heldY + (orbY - heldY) * m,
        heldZ + (orbZ - heldZ) * m,
      );
      scythePivot.rotation.set(
        heldRx + (orbRx - heldRx) * m,
        heldRy + (orbRy - heldRy) * m,
        heldRz + (orbRz - heldRz) * m,
      );
    } else {
      scythePivot.position.set(heldX, heldY, heldZ);
      scythePivot.rotation.set(heldRx, heldRy, heldRz);
    }

    handRightPivot.position.set(
      handRightBasePos.x + emote.handRightX,
      handRightBasePos.y + pose.handRightY + emote.handRightY,
      handRightBasePos.z + emote.handRightZ,
    );
    handRightPivot.rotation.set(
      handRightBaseRot.x + pose.scytheSwayX * 0.6,
      handRightBaseRot.y,
      handRightBaseRot.z + pose.scytheSwayZ * 0.8 + emote.handRightRotZ,
    );

    handLeftPivot.position.set(
      handLeftBasePos.x + emote.handLeftX,
      handLeftBasePos.y + pose.handLeftY + emote.handLeftY,
      handLeftBasePos.z + pose.handLeftZ + emote.handLeftZ,
    );
    handLeftPivot.rotation.set(
      handLeftBaseRot.x,
      handLeftBaseRot.y,
      handLeftBaseRot.z + emote.handLeftRotZ,
    );

    // Update GPU vertex-shader cloak hem rippling + Soul Fly directional streaming
    const rippleT = reducedMotion ? 0 : timeSec;
    cloakOuterMat.uniforms.uTime.value = rippleT;
    cloakInnerMat.uniforms.uTime.value = rippleT;
    outlineCloakMat.uniforms.uTime.value = rippleT;

    const outerAmp = baseOuterRipple + emote.cloakRippleBoost;
    const innerAmp = baseInnerRipple + emote.cloakRippleBoost * 0.65;
    cloakOuterMat.uniforms.uRippleAmp.value = outerAmp;
    outlineCloakMat.uniforms.uRippleAmp.value = outerAmp;
    cloakInnerMat.uniforms.uRippleAmp.value = innerAmp;

    streamVecOuter.set(emote.cloakStreamX, emote.cloakStreamY, emote.cloakStreamZ);
    streamVecInner.set(
      emote.cloakStreamX * 0.68,
      emote.cloakStreamY * 0.68,
      emote.cloakStreamZ * 0.68,
    );
    cloakOuterMat.uniforms.uStreamDir.value.copy(streamVecOuter);
    outlineCloakMat.uniforms.uStreamDir.value.copy(streamVecOuter);
    cloakInnerMat.uniforms.uStreamDir.value.copy(streamVecInner);

    // Breathing floating shadow disc (fades gently when soaring high during flights/portals)
    const altitude = Math.max(0, emote.rootY + emote.bodyY);
    const elevScale = Math.max(0.55, pose.shadowScale - altitude * 0.35);
    shadowMesh.scale.setScalar(elevScale);
    shadowMat.uniforms.uOpacity.value = Math.max(
      0.06,
      Math.min(0.55, pose.shadowOpacity - altitude * 0.25),
    );
  };

  const applyIdlePose: ReaperRig['applyIdlePose'] = (
    pose,
    timeSec,
    reducedMotion = false,
  ) => {
    applyPose(pose, createNeutralEmoteOverride(), timeSec, reducedMotion);
  };

  return {
    root,
    bodyGroup,
    hoodPivot,
    faceScreen,
    eyeLeft,
    eyeRight,
    cloakGroup,
    outerCloak,
    innerCloak,
    handRightPivot,
    handLeftPivot,
    scythePivot,
    shadowMesh,
    applyIdlePose,
    applyPose,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
