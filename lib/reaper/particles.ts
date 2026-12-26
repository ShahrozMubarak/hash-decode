import * as THREE from 'three';
import {
  createDriftSymbolSeeds,
  evalDriftSymbol,
  type DriftSymbolSeed,
} from './life';

export interface DriftSymbolsSystem {
  group: THREE.Group;
  update: (timeSec: number, camera: THREE.Camera, reducedMotion?: boolean) => void;
  dispose: () => void;
}

/**
 * Draws an 8-cell glowing neon-green code symbol & terminal-chip atlas onto an offscreen canvas,
 * matching the glowing emerald floating glyphs & square HUD bits in the Reaper Bot artwork.
 */
function createGlyphAtlasTexture(ice = false): THREE.CanvasTexture {
  const tint = (original:string,slate:string) => ice ? slate : original;
  const cols = 4;
  const rows = 2;
  const cellW = 128;
  const cellH = 128;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const drawCellGlow = (cx: number, cy: number) => {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
    grad.addColorStop(0, tint('rgba(92, 255, 175, 0.42)','rgba(191, 227, 242, 0.11)'));
    grad.addColorStop(0.55, tint('rgba(42, 220, 128, 0.14)','rgba(191, 227, 242, 0.035)'));
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 60, cy - 60, 120, 120);
  };

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const textGlyphs: Array<{ col: number; row: number; text: string; fontSize: number }> = [
    { col: 0, row: 0, text: '01', fontSize: 44 },
    { col: 1, row: 0, text: '</>', fontSize: 38 },
    { col: 2, row: 0, text: '{ }', fontSize: 42 },
    { col: 3, row: 0, text: '10', fontSize: 44 },
    { col: 0, row: 1, text: 'λ', fontSize: 52 },
    { col: 1, row: 1, text: '0x', fontSize: 42 },
  ];

  for (const g of textGlyphs) {
    const cx = g.col * cellW + cellW / 2;
    const cy = g.row * cellH + cellH / 2;
    drawCellGlow(cx, cy);
    ctx.font = `700 ${g.fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = tint('#9dffcc','#bfe3f2');
    ctx.fillText(g.text, cx, cy);
  }

  // Cell (2, 1): Glowing mini cyber terminal window square matching the reference art!
  {
    const cx = 2 * cellW + cellW / 2;
    const cy = 1 * cellH + cellH / 2;
    drawCellGlow(cx, cy);
    ctx.strokeStyle = tint('#9dffcc','#bfe3f2');
    ctx.lineWidth = 5;
    ctx.strokeRect(cx - 26, cy - 22, 52, 44);
    ctx.fillStyle = tint('#d4ffea','#d7edf5');
    ctx.fillRect(cx - 16, cy - 10, 14, 10);
    ctx.fillRect(cx + 6, cy - 10, 10, 5);
    ctx.fillRect(cx - 16, cy + 7, 32, 5);
  }

  // Cell (3, 1): Glowing bracketed pixel bit + trailing dashes matching the reference art!
  {
    const cx = 3 * cellW + cellW / 2;
    const cy = 1 * cellH + cellH / 2;
    drawCellGlow(cx, cy);
    ctx.strokeStyle = tint('#8cffc2','#9dc8dd');
    ctx.lineWidth = 5;
    ctx.strokeRect(cx - 28, cy - 18, 34, 34);
    ctx.fillStyle = tint('#d4ffea','#d7edf5');
    ctx.fillRect(cx - 16, cy - 6, 10, 10);
    ctx.beginPath();
    ctx.moveTo(cx + 16, cy - 12);
    ctx.lineTo(cx + 28, cy - 12);
    ctx.moveTo(cx + 16, cy + 2);
    ctx.lineTo(cx + 24, cy + 14);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

/**
 * Builds the Stage 2 ambient drifting glowing green code symbols particle field around Reaper Bot.
 */
export function createDriftSymbolsSystem(count = 22, ice = false): DriftSymbolsSystem {
  const group = new THREE.Group();
  group.name = 'DriftCodeSymbols';

  const atlas = createGlyphAtlasTexture(ice);
  const seeds: DriftSymbolSeed[] = createDriftSymbolSeeds(count);

  const cols = 4;
  const rows = 2;
  const items: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    geo: THREE.PlaneGeometry;
    seed: DriftSymbolSeed;
  }> = [];

  for (const seed of seeds) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const col = seed.glyphIndex % cols;
    const row = Math.floor(seed.glyphIndex / cols) % rows;
    // Flip V for Canvas top-to-bottom layout
    const u0 = col / cols;
    const u1 = (col + 1) / cols;
    const v1 = 1 - row / rows;
    const v0 = 1 - (row + 1) / rows;
    const uv = geo.attributes.uv;
    uv.setXY(0, u0, v1);
    uv.setXY(1, u1, v1);
    uv.setXY(2, u0, v0);
    uv.setXY(3, u1, v0);
    uv.needsUpdate = true;

    const mat = new THREE.MeshBasicMaterial({
      map: atlas,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `CodeSymbol_${seed.id}`;
    group.add(mesh);
    items.push({ mesh, mat, geo, seed });
  }

  const update: DriftSymbolsSystem['update'] = (
    timeSec,
    camera,
    reducedMotion = false,
  ) => {
    for (const item of items) {
      const tr = evalDriftSymbol(item.seed, timeSec, reducedMotion);
      item.mesh.position.set(tr.x, tr.y, tr.z);
      item.mesh.scale.setScalar(tr.scale);
      // Billboard cleanly toward camera while keeping gentle Z flutter
      item.mesh.quaternion.copy(camera.quaternion);
      item.mesh.rotateZ(tr.rotZ);
      item.mat.opacity = tr.opacity;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      atlas.dispose();
      for (const item of items) {
        item.geo.dispose();
        item.mat.dispose();
      }
    },
  };
}
