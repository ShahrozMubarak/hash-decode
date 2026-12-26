import * as THREE from 'three';
import { smoothstep } from './math';

export interface MantaEffects {
  group: THREE.Group;
  updateThinkBubbles: (intensity: number, timeSeconds: number) => void;
  updateSparkles: (intensity: number, progress: number) => void;
  dispose: () => void;
}

/**
 * Glossy translucent-silk bubble shader for the Think emote's 3 floating bubbles.
 */
function createBubbleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      void main() {
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vNormalView;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 light = normalize(vec3(-0.55, 0.8, 0.85));
        vec3 halfv = normalize(light + vec3(0.0, 0.0, 1.0));
        float spec = pow(max(0.0, dot(n, halfv)), 42.0);
        float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.1);

        vec3 base = mix(vec3(0.76, 0.86, 0.99), vec3(0.96, 0.98, 1.0), rim * 0.85);
        vec3 col = base + vec3(0.95, 0.98, 1.0) * spec * 0.95;
        float alpha = uOpacity * (0.58 + 0.36 * rim + 0.35 * spec);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
  });
}

/**
 * Luminous star/diamond sparkle material for Barrel Roll celebration sparkles.
 */
function createSparkleMaterial(hex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(hex) },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      void main() {
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormalView;
      void main() {
        float gleam = 0.78 + 0.22 * abs(normalize(vNormalView).z);
        gl_FragColor = vec4(uColor * gleam, uOpacity);
      }
    `,
  });
}

/**
 * Creates a crisp 4-point star / diamond BufferGeometry for Barrel Roll sparkles.
 */
function createStarGeometry(): THREE.BufferGeometry {
  const geo = new THREE.OctahedronGeometry(1, 0);
  // Stretch vertically & pinch slightly for a crisp stylized 3D sparkle star
  geo.scale(0.55, 1.15, 0.55);
  return geo;
}

interface SparkleSeed {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  angle: number;
  radius: number;
  height: number;
  zBias: number;
  phase: number;
  size: number;
  spinSpeed: number;
}

/**
 * Creates the 3 staggered Think bubbles and 16 celebratory Barrel Roll sparkles.
 */
export function createMantaEffects(): MantaEffects {
  const group = new THREE.Group();
  group.name = 'MantaEffects';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // --- 1. Think Bubbles (3 glossy bubbles appearing one by one) ---
  const bubbleGroup = new THREE.Group();
  bubbleGroup.name = 'ThinkBubbles';
  group.add(bubbleGroup);

  const bubbleGeo = new THREE.SphereGeometry(1, 24, 18);
  geometries.push(bubbleGeo);

  const bubbleConfigs = [
    { x: 0.62, y: 0.56, z: 0.52, r: 0.068, delay: 0.0 },
    { x: 0.86, y: 0.82, z: 0.44, r: 0.108, delay: 0.2 },
    { x: 1.18, y: 1.15, z: 0.34, r: 0.165, delay: 0.4 },
  ];

  const bubbles = bubbleConfigs.map((cfg) => {
    const mat = createBubbleMaterial();
    materials.push(mat);
    const mesh = new THREE.Mesh(bubbleGeo, mat);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.scale.setScalar(0.001);
    mesh.visible = false;
    bubbleGroup.add(mesh);
    return { mesh, mat, cfg };
  });

  // --- 2. Barrel Roll Celebration Sparkles ---
  const sparkleGroup = new THREE.Group();
  sparkleGroup.name = 'BarrelRollSparkles';
  group.add(sparkleGroup);

  const starGeo = createStarGeometry();
  geometries.push(starGeo);

  const palette = [0xffffff, 0xfff0a8, 0xc9e0ff, 0xffe0ee];
  const sparkleCount = 16;
  const sparkles: SparkleSeed[] = [];

  for (let i = 0; i < sparkleCount; i++) {
    const mat = createSparkleMaterial(palette[i % palette.length]);
    materials.push(mat);
    const mesh = new THREE.Mesh(starGeo, mat);
    mesh.visible = false;
    sparkleGroup.add(mesh);
    sparkles.push({
      mesh,
      mat,
      angle: (i / sparkleCount) * Math.PI * 2 + (i % 3) * 0.25,
      radius: 1.05 + ((i * 37) % 10) * 0.16,
      height: (((i * 29) % 11) - 5) * 0.16,
      zBias: (((i * 19) % 9) - 4) * 0.18,
      phase: (i * 0.618) % 1,
      size: 0.055 + ((i * 17) % 5) * 0.022,
      spinSpeed: 3.5 + (i % 4) * 1.4,
    });
  }

  const updateThinkBubbles = (intensity: number, timeSeconds: number) => {
    if (intensity <= 0.01) {
      bubbleGroup.visible = false;
      return;
    }
    bubbleGroup.visible = true;

    // 3.0s repeating staggered bubble cycle: bubble 1 -> bubble 2 -> bubble 3 appear one by one,
    // float gently together, then softly reset and bubble up again
    const cycle = 3.0;
    const tNorm = ((timeSeconds % cycle) + cycle) % cycle / cycle;

    for (let i = 0; i < bubbles.length; i++) {
      const { mesh, mat, cfg } = bubbles[i];
      // Pop-in window staggered by delay; fade-out smoothly at end of cycle
      const appear = smoothstep(cfg.delay, cfg.delay + 0.16, tNorm);
      const fadeOut = 1.0 - smoothstep(0.84, 0.98, tNorm);
      const life = appear * fadeOut * intensity;

      if (life <= 0.01) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      // Gentle elastic pop feel + buoyant drift
      const bob = Math.sin(timeSeconds * 2.4 + i * 1.1) * 0.032;
      const driftY = (tNorm - cfg.delay) * 0.11;
      const s = cfg.r * (0.45 + 0.55 * life);
      mesh.position.set(
        cfg.x + Math.sin(timeSeconds * 1.8 + i) * 0.02,
        cfg.y + bob + driftY,
        cfg.z,
      );
      mesh.scale.setScalar(Math.max(0.001, s));
      mat.uniforms.uOpacity.value = life;
    }
  };

  const updateSparkles = (intensity: number, progress: number) => {
    if (intensity <= 0.01) {
      sparkleGroup.visible = false;
      return;
    }
    sparkleGroup.visible = true;

    for (let i = 0; i < sparkles.length; i++) {
      const sp = sparkles[i];
      const localP = Math.max(0, progress - sp.phase * 0.25);
      const burst = Math.sin(Math.min(1, localP * 1.45) * Math.PI);
      const twinkle = 0.55 + 0.45 * Math.sin(progress * 26.0 + i * 1.7);
      const alpha = intensity * burst * twinkle;

      if (alpha <= 0.02) {
        sp.mesh.visible = false;
        continue;
      }
      sp.mesh.visible = true;

      const swirl = sp.angle + progress * Math.PI * 1.7;
      const r = sp.radius * (0.55 + 0.72 * Math.min(1, localP * 1.3));
      sp.mesh.position.set(
        Math.cos(swirl) * r,
        sp.height + Math.sin(swirl) * r * 0.55 + localP * 0.35,
        sp.zBias + Math.cos(swirl * 1.3) * 0.35,
      );
      sp.mesh.rotation.set(
        progress * sp.spinSpeed,
        progress * sp.spinSpeed * 1.3,
        swirl,
      );
      sp.mesh.scale.setScalar(sp.size * (0.65 + 0.7 * burst));
      sp.mat.uniforms.uOpacity.value = Math.min(1, alpha);
    }
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
  };

  return {
    group,
    updateThinkBubbles,
    updateSparkles,
    dispose,
  };
}
