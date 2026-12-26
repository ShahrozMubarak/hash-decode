import * as THREE from 'three';
import { MANTA_TEX_BOUNDS } from './geometry';

function worldToCanvas(
  x: number,
  z: number,
  size: number,
): [number, number] {
  const u = (x - MANTA_TEX_BOUNDS.xMin) / (MANTA_TEX_BOUNDS.xMax - MANTA_TEX_BOUNDS.xMin);
  // Flip V so canvas Y=0 corresponds to front (+Z = zMax)
  const v = (MANTA_TEX_BOUNDS.zMax - z) / (MANTA_TEX_BOUNDS.zMax - MANTA_TEX_BOUNDS.zMin);
  return [u * size, v * size];
}

function worldRadiusToPx(r: number, size: number): number {
  return (r / (MANTA_TEX_BOUNDS.xMax - MANTA_TEX_BOUNDS.xMin)) * size;
}

interface Spot {
  x: number;
  z: number;
  r: number;
  alpha?: number;
}

/**
 * Deterministic ventral belly spots along both trailing wing margins,
 * matching the organic clusters of darker blue round spots in the reference art.
 */
function buildVentralSpots(): Spot[] {
  const halfSpots: Spot[] = [
    // Inner-rear belly margin near pelvic fins (cleanly inside the periwinkle belly)
    { x: 0.22, z: -0.78, r: 0.026 },
    { x: 0.34, z: -0.82, r: 0.042 },
    { x: 0.46, z: -0.76, r: 0.025 },
    { x: 0.54, z: -0.70, r: 0.048 },
    { x: 0.42, z: -0.68, r: 0.020 },
    { x: 0.65, z: -0.66, r: 0.032 },
    { x: 0.76, z: -0.59, r: 0.052 },
    { x: 0.61, z: -0.58, r: 0.022 },
    { x: 0.88, z: -0.53, r: 0.030 },
    { x: 0.98, z: -0.47, r: 0.054 },
    { x: 0.83, z: -0.46, r: 0.024 },
    { x: 1.10, z: -0.42, r: 0.034 },
    { x: 1.22, z: -0.37, r: 0.048 },
    { x: 1.04, z: -0.35, r: 0.021 },
    { x: 1.34, z: -0.32, r: 0.028 },
    { x: 1.46, z: -0.27, r: 0.044 },
    { x: 1.29, z: -0.25, r: 0.020 },
    { x: 1.59, z: -0.22, r: 0.032 },
    { x: 1.72, z: -0.17, r: 0.036 },
    { x: 1.54, z: -0.15, r: 0.019 },
    { x: 1.85, z: -0.12, r: 0.026 },
    { x: 1.98, z: -0.08, r: 0.024 },
    // Delicate inner companion dots stepping softly toward belly center
    { x: 0.50, z: -0.60, r: 0.018, alpha: 0.82 },
    { x: 0.71, z: -0.50, r: 0.022, alpha: 0.84 },
    { x: 0.92, z: -0.39, r: 0.024, alpha: 0.85 },
    { x: 1.15, z: -0.29, r: 0.021, alpha: 0.82 },
    { x: 1.38, z: -0.20, r: 0.019, alpha: 0.80 },
    { x: 0.30, z: -0.71, r: 0.017, alpha: 0.78 },
    // Cute tiny dots on the pelvic fin lobes
    { x: 0.35, z: -0.96, r: 0.026, alpha: 0.85 },
    { x: 0.46, z: -0.99, r: 0.020, alpha: 0.82 },
  ];

  // Mirror across centerline with slight natural organic offset so left/right feel hand-painted
  const all: Spot[] = [];
  for (let i = 0; i < halfSpots.length; i++) {
    const s = halfSpots[i];
    all.push(s);
    const jitterX = ((i * 37) % 11 - 5) * 0.004;
    const jitterZ = ((i * 53) % 9 - 4) * 0.004;
    const jitterR = 1 + (((i * 29) % 7) - 3) * 0.035;
    all.push({
      x: -(s.x + jitterX),
      z: s.z + jitterZ,
      r: s.r * jitterR,
      alpha: s.alpha,
    });
  }
  return all;
}

/**
 * Deterministic light-periwinkle dorsal spots across the brow/forehead and
 * upper shoulders, matching the pale dots on the darker blue upper head in the image.
 */
function buildDorsalSpots(): Spot[] {
  const halfSpots: Spot[] = [
    // Forehead & brow cluster behind/beside the twin head bumps
    { x: 0.44, z: 0.62, r: 0.034 },
    { x: 0.56, z: 0.56, r: 0.024 },
    { x: 0.67, z: 0.49, r: 0.042 },
    { x: 0.53, z: 0.45, r: 0.022 },
    { x: 0.8, z: 0.42, r: 0.032 },
    { x: 0.92, z: 0.36, r: 0.025 },
    { x: 0.72, z: 0.34, r: 0.019 },
    { x: 1.05, z: 0.29, r: 0.036 },
    { x: 1.19, z: 0.23, r: 0.024 },
    { x: 1.32, z: 0.17, r: 0.028 },
    { x: 1.48, z: 0.12, r: 0.021 },
    // Gentle shoulder & mid-back accents
    { x: 0.42, z: 0.34, r: 0.026, alpha: 0.72 },
    { x: 0.58, z: 0.22, r: 0.034, alpha: 0.68 },
    { x: 0.34, z: 0.16, r: 0.02, alpha: 0.65 },
    { x: 0.75, z: 0.12, r: 0.028, alpha: 0.68 },
    { x: 0.52, z: 0.02, r: 0.024, alpha: 0.62 },
    { x: 0.96, z: 0.05, r: 0.022, alpha: 0.65 },
    { x: 0.66, z: -0.14, r: 0.025, alpha: 0.58 },
    { x: 0.44, z: -0.26, r: 0.02, alpha: 0.55 },
    { x: 0.3, z: -0.42, r: 0.022, alpha: 0.52 },
  ];

  const all: Spot[] = [];
  for (let i = 0; i < halfSpots.length; i++) {
    const s = halfSpots[i];
    all.push(s);
    const jitterX = ((i * 41) % 9 - 4) * 0.005;
    const jitterZ = ((i * 23) % 7 - 3) * 0.005;
    all.push({
      x: -(s.x + jitterX),
      z: s.z + jitterZ,
      r: s.r,
      alpha: s.alpha,
    });
  }
  return all;
}

export interface MantaTextures {
  dorsalMap: THREE.CanvasTexture;
  ventralMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates crisp 1024x1024 procedural albedo textures for dorsal (back/edges)
 * and ventral (periwinkle belly) surfaces with zero external image dependencies.
 */
export function createMantaTextures(maxAnisotropy = 4, size: 512 | 1024 = 1024): MantaTextures {

  // --- 1. Ventral (Periwinkle Belly #AEC0EC + darker blue margin spots #5F73AE) ---
  const vCanvas = document.createElement('canvas');
  vCanvas.width = size;
  vCanvas.height = size;
  const vCtx = vCanvas.getContext('2d')!;

  // Base periwinkle with subtle warm-bright center belly glow
  vCtx.fillStyle = '#AEC0EC';
  vCtx.fillRect(0, 0, size, size);

  const [cxV, cyV] = worldToCanvas(0, 0.05, size);
  const bellyGrad = vCtx.createRadialGradient(
    cxV,
    cyV,
    size * 0.04,
    cxV,
    cyV,
    size * 0.42,
  );
  bellyGrad.addColorStop(0, 'rgba(196, 211, 247, 0.36)');
  bellyGrad.addColorStop(0.6, 'rgba(174, 192, 236, 0.0)');
  bellyGrad.addColorStop(1, 'rgba(130, 152, 210, 0.22)');
  vCtx.fillStyle = bellyGrad;
  vCtx.fillRect(0, 0, size, size);

  // Draw crisp darker blue round spots along both trailing wing margins
  const ventralSpots = buildVentralSpots();
  for (const spot of ventralSpots) {
    const [px, py] = worldToCanvas(spot.x, spot.z, size);
    const pr = worldRadiusToPx(spot.r, size);
    const a = spot.alpha ?? 0.92;
    const g = vCtx.createRadialGradient(px, py, pr * 0.68, px, py, pr);
    g.addColorStop(0, `rgba(95, 115, 174, ${a})`);
    g.addColorStop(0.86, `rgba(95, 115, 174, ${a * 0.94})`);
    g.addColorStop(1, 'rgba(95, 115, 174, 0)');
    vCtx.fillStyle = g;
    vCtx.beginPath();
    vCtx.arc(px, py, pr, 0, Math.PI * 2);
    vCtx.fill();
  }

  // --- 2. Dorsal (Darker Royal/Slate Blue #5F73AE + light periwinkle brow/shoulder spots) ---
  const dCanvas = document.createElement('canvas');
  dCanvas.width = size;
  dCanvas.height = size;
  const dCtx = dCanvas.getContext('2d')!;

  dCtx.fillStyle = '#5F73AE';
  dCtx.fillRect(0, 0, size, size);

  // Subtle deeper indigo shading along spine and outer wingtips for sculptural depth
  const [cxD, cyD] = worldToCanvas(0, 0.12, size);
  const backGrad = dCtx.createRadialGradient(
    cxD,
    cyD,
    size * 0.05,
    cxD,
    cyD,
    size * 0.52,
  );
  backGrad.addColorStop(0, 'rgba(116, 138, 200, 0.26)');
  backGrad.addColorStop(0.55, 'rgba(95, 115, 174, 0.0)');
  backGrad.addColorStop(1, 'rgba(65, 82, 138, 0.35)');
  dCtx.fillStyle = backGrad;
  dCtx.fillRect(0, 0, size, size);

  // Draw crisp pale-periwinkle round spots across the brow & shoulders
  const dorsalSpots = buildDorsalSpots();
  for (const spot of dorsalSpots) {
    const [px, py] = worldToCanvas(spot.x, spot.z, size);
    const pr = worldRadiusToPx(spot.r, size);
    const a = spot.alpha ?? 0.88;
    const g = dCtx.createRadialGradient(px, py, pr * 0.66, px, py, pr);
    g.addColorStop(0, `rgba(198, 213, 247, ${a})`);
    g.addColorStop(0.84, `rgba(174, 192, 236, ${a * 0.92})`);
    g.addColorStop(1, 'rgba(174, 192, 236, 0)');
    dCtx.fillStyle = g;
    dCtx.beginPath();
    dCtx.arc(px, py, pr, 0, Math.PI * 2);
    dCtx.fill();
  }

  const configureTex = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace; // Shader converts sRGB -> linear explicitly before Silk lighting
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(maxAnisotropy, 8);
    tex.needsUpdate = true;
    return tex;
  };

  const dorsalMap = configureTex(dCanvas);
  const ventralMap = configureTex(vCanvas);

  return {
    dorsalMap,
    ventralMap,
    dispose: () => {
      dorsalMap.dispose();
      ventralMap.dispose();
    },
  };
}
