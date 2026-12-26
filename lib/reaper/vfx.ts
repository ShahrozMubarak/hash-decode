import * as THREE from 'three';
import { clamp, lerp } from './math';
import type { EmotePoseOverride } from './emotes';

export interface ReaperVfxSystem {
  group: THREE.Group;
  update: (
    emote: EmotePoseOverride,
    timeSec: number,
    camera: THREE.Camera,
    coralPortal?: boolean,
  ) => void;
  dispose: () => void;
}

/**
 * Generates a crisp neon-green binary (`01 / 10`) texture for the Glitch Teleport cubes.
 */
function createBinaryCubeTexture(): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#091f18';
  ctx.fillRect(0, 0, s, s);

  ctx.strokeStyle = '#4bffa8';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, s - 8, s - 8);

  ctx.fillStyle = '#9dffcc';
  ctx.font = '700 40px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('01', s / 2, s * 0.34);
  ctx.fillStyle = '#52ffa6';
  ctx.fillText('10', s / 2, s * 0.70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

/**
 * Creates a glowing tapered crescent energy arc geometry for Scythe Spin & Slash flashes.
 */
function createTrailRibbonGeometry(
  innerR: number,
  outerR: number,
  arcRadians: number,
  segs = 32,
): THREE.BufferGeometry {
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const uvs = new Float32Array((segs + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = faint tail -> 1 = bright leading edge
    const ang = -arcRadians * (1 - t);
    const c = Math.cos(ang);
    const s = Math.sin(ang);

    const v0 = i * 2;
    const v1 = i * 2 + 1;
    positions[v0 * 3] = c * innerR;
    positions[v0 * 3 + 1] = 0;
    positions[v0 * 3 + 2] = s * innerR;
    uvs[v0 * 2] = t;
    uvs[v0 * 2 + 1] = 0;

    positions[v1 * 3] = c * outerR;
    positions[v1 * 3 + 1] = 0;
    positions[v1 * 3 + 2] = s * outerR;
    uvs[v1 * 2] = t;
    uvs[v1 * 2 + 1] = 1;

    if (i < segs) {
      const a = i * 2;
      const b = i * 2 + 1;
      const cc = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, b, d, a, d, cc);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createPortalMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 0 },
      uCoral: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAlpha;
      uniform float uCoral;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // Tall vertical rift oval
        vec2 q = vec2(p.x * 1.45, p.y);
        float r = length(q);
        float ang = atan(q.y, q.x);

        // Swirling energy tendrils
        float swirl = sin(ang * 5.0 - uTime * 7.5 + r * 9.0) * 0.5 + 0.5;
        float coreMask = smoothstep(0.96, 0.42, r);
        float rimGlow = exp(-pow((r - 0.72) * 5.4, 2.0));
        float innerCore = smoothstep(0.55, 0.0, r);

        vec3 voidCol = mix(vec3(0.01, 0.08, 0.06),vec3(0.105,0.015,0.025),uCoral);
        vec3 emeraldCol = mix(vec3(0.20, 0.96, 0.58),vec3(0.95,0.27,0.24),uCoral);
        vec3 hotMint = mix(vec3(0.78, 1.0, 0.90),vec3(1.0,0.77,0.64),uCoral);

        vec3 col = mix(voidCol, emeraldCol, rimGlow * (0.75 + 0.45 * swirl));
        col += hotMint * pow(rimGlow, 2.2) * 0.85;
        col = mix(col, mix(vec3(0.02, 0.16, 0.12),vec3(0.15,0.03,0.035),uCoral), innerCore * 0.65);

        float alpha = clamp((coreMask * 0.88 + rimGlow * 0.95) * uAlpha, 0.0, 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function createTrailMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uAlpha: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying vec2 vUv;

      void main() {
        float lengthFade = pow(vUv.x, 1.85);
        float edgeFade = sin(vUv.y * 3.14159265);
        float core = smoothstep(0.28, 0.92, vUv.y) * smoothstep(0.35, 1.0, vUv.x);
        vec3 col = mix(vec3(0.14, 0.92, 0.52), vec3(0.82, 1.0, 0.92), core);
        float a = lengthFade * edgeFade * uAlpha * 0.92;
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
}

function createSlashFlashMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uAlpha: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // Razor crescent slash streak tapering sharply at both tips
        float yOff = p.y - (p.x * p.x) * 0.38 + 0.14;
        float thick = max(0.04, (1.0 - p.x * p.x) * 0.28);
        float band = exp(-pow(yOff / thick, 2.0)) * smoothstep(1.0, 0.65, abs(p.x));
        vec3 col = mix(vec3(0.22, 0.98, 0.58), vec3(0.92, 1.0, 0.96), smoothstep(0.45, 0.95, band));
        float a = band * uAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
}

/**
 * Builds the complete pooled Stage 4 procedural 3D VFX system:
 * 1. Scythe Spin luminous emerald orbit trail ribbon
 * 2. Glitch Teleport 56-cube binary streaming InstancedMesh
 * 3. Portal Slash dual swirling glowing emerald rifts + slash arc
 * 4. Bug Hunt animated digital cyber-bug + slice explosion + celebration sparkles
 * 5. Soul Fly glowing emerald wisp trail
 */
export function createReaperVfxSystem(): ReaperVfxSystem {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  group.name = 'ReaperAdvancedVfx';

  // --- 1. Scythe Spin Trail Ribbon ---
  const spinTrailGeo = track(createTrailRibbonGeometry(0.92, 1.62, Math.PI * 1.25, 36));
  const spinTrailMat = track(createTrailMaterial());
  const spinTrailMesh = new THREE.Mesh(spinTrailGeo, spinTrailMat);
  spinTrailMesh.name = 'ScytheSpinTrail';
  spinTrailMesh.visible = false;
  // Slightly tilted ring around Reaper Bot's torso
  spinTrailMesh.position.set(0.06, 0.34, 0.05);
  spinTrailMesh.rotation.set(0.22, 0, -0.10);
  group.add(spinTrailMesh);

  // --- 2. Glitch Teleport Binary Cubes InstancedMesh (56 cubes) ---
  const cubeCount = 56;
  const cubeGeo = track(new THREE.BoxGeometry(0.145, 0.145, 0.145));
  const cubeTex = track(createBinaryCubeTexture());
  const cubeMat = track(
    new THREE.MeshBasicMaterial({
      map: cubeTex,
      transparent: true,
      opacity: 0.95,
    }),
  );
  const cubesMesh = new THREE.InstancedMesh(cubeGeo, cubeMat, cubeCount);
  cubesMesh.name = 'GlitchBinaryCubes';
  cubesMesh.visible = false;
  cubesMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(cubesMesh);

  // Deterministic per-cube seeds (starting silhouette offsets + stagger delay + wave arc)
  const cubeSeeds = Array.from({ length: cubeCount }, (_, i) => {
    const r = (k: number) => {
      const s = Math.sin((i * 13 + k) * 43.17) * 43758.5453;
      return s - Math.floor(s);
    };
    const ang = r(1) * Math.PI * 2;
    const rad = 0.12 + r(2) * 0.56;
    return {
      ox: Math.cos(ang) * rad,
      oy: (r(3) - 0.45) * 1.45,
      oz: (r(4) - 0.5) * 0.6,
      delay: r(5) * 0.34,
      arcY: (r(6) - 0.45) * 1.05,
      arcZ: (r(7) - 0.5) * 0.9,
      spinX: (r(8) - 0.5) * 9,
      spinY: (r(9) - 0.5) * 9,
      scale: 0.65 + r(10) * 0.72,
    };
  });

  // --- 3. Portal Slash Dual Glowing Rifts + Diagonal Slash Arc ---
  const portalGeo = track(new THREE.PlaneGeometry(1.45, 2.25));
  const portal1Mat = track(createPortalMaterial());
  const portal1Mesh = new THREE.Mesh(portalGeo, portal1Mat);
  portal1Mesh.name = 'PortalRift1';
  portal1Mesh.visible = false;
  group.add(portal1Mesh);

  const portal2Mat = track(createPortalMaterial());
  const portal2Mesh = new THREE.Mesh(portalGeo, portal2Mat);
  portal2Mesh.name = 'PortalRift2';
  portal2Mesh.visible = false;
  group.add(portal2Mesh);

  const slashGeo = track(new THREE.PlaneGeometry(1.75, 0.92));
  const slashMat = track(createSlashFlashMaterial());
  const slashMesh = new THREE.Mesh(slashGeo, slashMat);
  slashMesh.name = 'ScytheSlashFlash';
  slashMesh.visible = false;
  group.add(slashMesh);

  // --- 4. Bug Hunt: Cute Glowing Digital Cyber-Bug + Slice Burst + Celebration Sparkles ---
  const bugGroup = new THREE.Group();
  bugGroup.name = 'CyberBug';
  bugGroup.visible = false;
  group.add(bugGroup);

  const bugBodyMat = track(new THREE.MeshBasicMaterial({ color: 0x1a131b }));
  const bugGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xff5566 }));
  const bugCoreMat = track(new THREE.MeshBasicMaterial({ color: 0xffc857 }));

  const bugShellGeo = track(new THREE.SphereGeometry(0.115, 14, 10));
  bugShellGeo.scale(1.25, 0.78, 0.95);
  const bugShell = new THREE.Mesh(bugShellGeo, bugBodyMat);
  bugGroup.add(bugShell);

  // Glowing neon red-coral cyber circuit stripe + eyes on beetle shell
  const stripeGeo = track(new THREE.BoxGeometry(0.18, 0.045, 0.17));
  const stripe = new THREE.Mesh(stripeGeo, bugGlowMat);
  stripe.position.set(0, 0.04, 0);
  bugGroup.add(stripe);

  const bugHeadGeo = track(new THREE.SphereGeometry(0.068, 12, 10));
  const bugHead = new THREE.Mesh(bugHeadGeo, bugBodyMat);
  bugHead.position.set(0.135, -0.01, 0);
  bugGroup.add(bugHead);

  const bugEyeGeo = track(new THREE.SphereGeometry(0.022, 8, 8));
  const bugEyeL = new THREE.Mesh(bugEyeGeo, bugCoreMat);
  bugEyeL.position.set(0.175, 0.018, 0.032);
  bugGroup.add(bugEyeL);
  const bugEyeR = new THREE.Mesh(bugEyeGeo, bugCoreMat);
  bugEyeR.position.set(0.175, 0.018, -0.032);
  bugGroup.add(bugEyeR);

  // 2 glowing antennae
  const antGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 6));
  const antL = new THREE.Mesh(antGeo, bugGlowMat);
  antL.position.set(0.19, 0.075, 0.03);
  antL.rotation.set(0.25, 0, -0.65);
  bugGroup.add(antL);
  const antR = new THREE.Mesh(antGeo, bugGlowMat);
  antR.position.set(0.19, 0.075, -0.03);
  antR.rotation.set(-0.25, 0, -0.65);
  bugGroup.add(antR);

  // 6 animated crawling legs
  const legGeo = track(new THREE.CylinderGeometry(0.01, 0.008, 0.11, 6));
  const bugLegs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? 1 : -1;
    const idx = i % 3;
    const leg = new THREE.Mesh(legGeo, bugGlowMat);
    leg.position.set(-0.07 + idx * 0.07, -0.06, side * 0.095);
    leg.rotation.x = side * 0.65;
    bugGroup.add(leg);
    bugLegs.push(leg);
  }

  // Bug slice burst cubes (14 tiny red/emerald pixels flying outward when sliced!)
  const burstCount = 14;
  const burstGeo = track(new THREE.BoxGeometry(0.065, 0.065, 0.065));
  const burstMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xff6277,
      transparent: true,
      opacity: 1,
    }),
  );
  const bugBurstMesh = new THREE.InstancedMesh(burstGeo, burstMat, burstCount);
  bugBurstMesh.name = 'BugSliceBurst';
  bugBurstMesh.visible = false;
  bugBurstMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(bugBurstMesh);

  // Celebration emerald sparkles around Reaper Bot after catching the bug!
  const sparkCount = 12;
  const sparkGeo = track(new THREE.OctahedronGeometry(0.07, 0));
  const sparkMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x7effc0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const celebMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  celebMesh.name = 'BugCelebrationSparkles';
  celebMesh.visible = false;
  celebMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(celebMesh);

  // --- 5. Soul Fly Glowing Emerald Wisp Trail (18 pooled trailing orbs) ---
  const wispCount = 18;
  const wispGeo = track(new THREE.SphereGeometry(0.11, 10, 8));
  const wispMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4dffaa,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const wispMesh = new THREE.InstancedMesh(wispGeo, wispMat, wispCount);
  wispMesh.name = 'SoulFlyTrailWisps';
  wispMesh.visible = false;
  wispMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(wispMesh);

  const wispHistory: Array<{ x: number; y: number; z: number }> = Array.from(
    { length: wispCount },
    () => ({ x: 0, y: 0, z: -0.15 }),
  );
  let wispWasActive = false;

  // Reusable scratch objects (zero per-frame allocations!)
  const dummyObj = new THREE.Object3D();

  const update: ReaperVfxSystem['update'] = (emote, timeSec, camera, coralPortal = false) => {
    portal1Mat.uniforms.uCoral.value = coralPortal ? 1 : 0;
    portal2Mat.uniforms.uCoral.value = coralPortal ? 1 : 0;
    // 1. Scythe Spin Trail Ribbon
    if (emote.scytheTrailAlpha > 0.01) {
      spinTrailMesh.visible = true;
      spinTrailMat.uniforms.uAlpha.value = emote.scytheTrailAlpha;
      spinTrailMesh.position.set(
        emote.rootX + 0.06,
        emote.rootY + 0.34,
        emote.rootZ + 0.05,
      );
      spinTrailMesh.rotation.set(0.24, -emote.scytheOrbitAngle + 0.35, -0.10);
    } else {
      spinTrailMesh.visible = false;
    }

    // 2. Glitch Teleport Binary Cubes Stream
    if (emote.vfxCubes.active) {
      cubesMesh.visible = true;
      const { streamT, fromX, fromY, toX, toY, scatterAmp } = emote.vfxCubes;
      for (let i = 0; i < cubeCount; i++) {
        const s = cubeSeeds[i];
        // Staggered progress per cube so they stream in a lush cyber-ribbon across the screen!
        const localT = clamp((streamT - s.delay * 0.55) / (1 - s.delay * 0.55), 0, 1);
        const smoothT = localT * localT * (3 - 2 * localT);
        const midEnv = Math.sin(smoothT * Math.PI);

        // Start in Reaper silhouette -> scatter into ribbon arc -> coalesce into target silhouette!
        const cx =
          lerp(fromX + s.ox, toX + s.ox, smoothT) +
          Math.sin(smoothT * Math.PI * 2 + i) * 0.14 * midEnv * scatterAmp;
        const cy =
          lerp(fromY + s.oy, toY + s.oy, smoothT) +
          s.arcY * midEnv * scatterAmp;
        const cz = s.oz + s.arcZ * midEnv * scatterAmp;

        const sc = s.scale * (0.45 + 0.72 * midEnv);
        dummyObj.position.set(cx, cy, cz);
        dummyObj.rotation.set(
          timeSec * s.spinX * 0.4 + i,
          timeSec * s.spinY * 0.4 + i * 0.7,
          midEnv * 1.4,
        );
        dummyObj.scale.setScalar(sc);
        dummyObj.updateMatrix();
        cubesMesh.setMatrixAt(i, dummyObj.matrix);
      }
      cubesMesh.instanceMatrix.needsUpdate = true;
    } else {
      cubesMesh.visible = false;
    }

    // 3. Portal Slash Dual Glowing Rifts
    const vp = emote.vfxPortal;
    if (vp.p1Alpha > 0.01) {
      portal1Mesh.visible = true;
      portal1Mesh.position.set(vp.p1X, vp.p1Y, vp.p1Z);
      portal1Mesh.quaternion.copy(camera.quaternion);
      portal1Mesh.scale.set(0.3 + 0.7 * vp.p1Alpha, 0.2 + 0.8 * vp.p1Alpha, 1);
      portal1Mat.uniforms.uTime.value = timeSec;
      portal1Mat.uniforms.uAlpha.value = vp.p1Alpha;
    } else {
      portal1Mesh.visible = false;
    }

    if (vp.p2Alpha > 0.01) {
      portal2Mesh.visible = true;
      portal2Mesh.position.set(vp.p2X, vp.p2Y, vp.p2Z);
      portal2Mesh.quaternion.copy(camera.quaternion);
      portal2Mesh.scale.set(0.4 + 0.85 * vp.p2Alpha, 0.3 + 0.9 * vp.p2Alpha, 1);
      portal2Mat.uniforms.uTime.value = timeSec + 1.7;
      portal2Mat.uniforms.uAlpha.value = vp.p2Alpha;
    } else {
      portal2Mesh.visible = false;
    }

    // Shared Scythe Slash Flash (used by both Portal Slash & Bug Hunt!)
    const vb = emote.vfxBug;
    const usePortalSlash = vp.slashAlpha >= vb.slashAlpha;
    const flashAlpha = usePortalSlash ? vp.slashAlpha : vb.slashAlpha;
    if (flashAlpha > 0.02) {
      slashMesh.visible = true;
      slashMesh.position.set(
        usePortalSlash ? vp.slashX : vb.slashX,
        usePortalSlash ? vp.slashY : vb.slashY,
        0.78,
      );
      slashMesh.quaternion.copy(camera.quaternion);
      slashMesh.rotateZ(usePortalSlash ? vp.slashRotZ : vb.slashRotZ);
      const s = 0.75 + 0.45 * flashAlpha;
      slashMesh.scale.set(s, s, 1);
      slashMat.uniforms.uAlpha.value = flashAlpha;
    } else {
      slashMesh.visible = false;
    }

    // 4. Bug Hunt: Crawling Cyber-Bug + Slice Burst + Celebration Sparkles
    if (vb.active && !vb.sliced) {
      bugGroup.visible = true;
      bugGroup.position.set(vb.x, vb.y, vb.z);
      bugGroup.rotation.set(0.22, vb.rotZ === 0 ? 0.15 : Math.PI - 0.15, 0);
      // Wiggle 6 tiny beetle legs!
      for (let i = 0; i < bugLegs.length; i++) {
        const phase = vb.crawlPhase + i * 1.1;
        bugLegs[i].rotation.z = Math.sin(phase) * 0.55;
      }
      antL.rotation.z = -0.65 + Math.sin(vb.crawlPhase * 0.7) * 0.25;
      antR.rotation.z = -0.65 - Math.sin(vb.crawlPhase * 0.7) * 0.25;
    } else {
      bugGroup.visible = false;
    }

    if (vb.active && vb.sliced && vb.sliceProgress < 0.99) {
      bugBurstMesh.visible = true;
      burstMat.opacity = 1 - vb.sliceProgress;
      for (let i = 0; i < burstCount; i++) {
        const ang = (i / burstCount) * Math.PI * 2 + 0.3;
        const speed = 0.55 + (i % 4) * 0.28;
        const p = vb.sliceProgress;
        dummyObj.position.set(
          vb.x + Math.cos(ang) * speed * p,
          vb.y + Math.sin(ang) * speed * p + 0.35 * p * (1 - p),
          vb.z + ((i % 3) - 1) * 0.22 * p,
        );
        dummyObj.rotation.set(p * 6 + i, p * 8 + i * 2, 0);
        dummyObj.scale.setScalar(1 - p * 0.75);
        dummyObj.updateMatrix();
        bugBurstMesh.setMatrixAt(i, dummyObj.matrix);
      }
      bugBurstMesh.instanceMatrix.needsUpdate = true;
    } else {
      bugBurstMesh.visible = false;
    }

    if (vb.celebAlpha > 0.02) {
      celebMesh.visible = true;
      sparkMat.opacity = vb.celebAlpha * 0.9;
      for (let i = 0; i < sparkCount; i++) {
        const ang = (i / sparkCount) * Math.PI * 2 + timeSec * 2.2;
        const rad = 0.95 + (i % 3) * 0.35 + (1 - vb.celebAlpha) * 0.25;
        dummyObj.position.set(
          Math.cos(ang) * rad,
          0.35 + Math.sin(ang * 2 + timeSec * 3) * 0.55,
          0.25 + Math.sin(ang) * 0.3,
        );
        dummyObj.rotation.set(timeSec * 3 + i, timeSec * 4, 0);
        dummyObj.scale.setScalar((0.6 + 0.5 * Math.sin(timeSec * 8 + i)) * vb.celebAlpha);
        dummyObj.updateMatrix();
        celebMesh.setMatrixAt(i, dummyObj.matrix);
      }
      celebMesh.instanceMatrix.needsUpdate = true;
    } else {
      celebMesh.visible = false;
    }

    // 5. Soul Fly Glowing Wisp Trail
    const vs = emote.vfxSoulTrail;
    if (vs.active && vs.alpha > 0.02) {
      if (!wispWasActive) {
        for (let i = 0; i < wispCount; i++) {
          wispHistory[i].x = vs.headX;
          wispHistory[i].y = vs.headY;
          wispHistory[i].z = vs.headZ;
        }
        wispWasActive = true;
      } else {
        // Shift trail history cleanly with zero allocations
        for (let i = wispCount - 1; i > 0; i--) {
          wispHistory[i].x = lerp(wispHistory[i].x, wispHistory[i - 1].x, 0.58);
          wispHistory[i].y = lerp(wispHistory[i].y, wispHistory[i - 1].y, 0.58);
          wispHistory[i].z = lerp(wispHistory[i].z, wispHistory[i - 1].z, 0.58);
        }
        wispHistory[0].x = vs.headX;
        wispHistory[0].y = vs.headY - 0.15;
        wispHistory[0].z = vs.headZ;
      }

      wispMesh.visible = true;
      wispMat.opacity = vs.alpha * 0.52;
      for (let i = 0; i < wispCount; i++) {
        const frac = 1 - i / wispCount;
        const h = wispHistory[i];
        dummyObj.position.set(
          h.x + Math.sin(timeSec * 6 + i * 0.8) * 0.05 * (1 - frac),
          h.y + Math.cos(timeSec * 5 + i * 0.7) * 0.05 * (1 - frac),
          h.z,
        );
        dummyObj.rotation.set(0, 0, 0);
        dummyObj.scale.setScalar(Math.max(0.05, frac * 1.35 * vs.alpha));
        dummyObj.updateMatrix();
        wispMesh.setMatrixAt(i, dummyObj.matrix);
      }
      wispMesh.instanceMatrix.needsUpdate = true;
    } else {
      wispMesh.visible = false;
      wispWasActive = false;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
