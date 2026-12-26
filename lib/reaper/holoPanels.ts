import * as THREE from 'three';

export interface HoloPanelsSystem {
  group: THREE.Group;
  update: (params: {
    alpha: number;
    orbitAngle: number;
    timeSec: number;
    camera: THREE.Camera;
  }) => void;
  dispose: () => void;
}

/**
 * Creates a glowing futuristic emerald holographic terminal card CanvasTexture
 * with one of 3 distinct UI layouts (code diff, waveform telemetry, node graph).
 */
function createHoloCardTexture(variant: 0 | 1 | 2): THREE.CanvasTexture {
  const w = 256;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Translucent dark-emerald holographic glass backing
  ctx.fillStyle = 'rgba(10, 44, 34, 0.68)';
  ctx.fillRect(8, 8, w - 16, h - 16);

  // Crisp glowing wireframe border + corner brackets
  ctx.strokeStyle = 'rgba(84, 255, 174, 0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Header bar
  ctx.fillStyle = 'rgba(66, 255, 160, 0.24)';
  ctx.fillRect(10, 10, w - 20, 26);

  ctx.fillStyle = '#a8ffd4';
  ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  const titles = ['SYS://ANALYZE', 'MEM://WAVE_02', 'AST://SOLVER'];
  ctx.fillText(titles[variant], 20, 27);

  // Subtle horizontal scanlines
  ctx.fillStyle = 'rgba(120, 255, 190, 0.08)';
  for (let y = 42; y < h - 12; y += 6) {
    ctx.fillRect(12, y, w - 24, 2);
  }

  if (variant === 0) {
    // Code lines + progress bar
    const lines = [
      '01 > scan(tree)',
      '02 > eval: 0x9F',
      '03 > match: 98%',
      '04 > sync... OK',
    ];
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    lines.forEach((ln, idx) => {
      ctx.fillStyle = idx === 2 ? '#e4fff2' : '#74ffbc';
      ctx.fillText(ln, 20, 62 + idx * 24);
    });
    ctx.strokeStyle = '#5effb0';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 152, w - 40, 16);
    ctx.fillStyle = '#5effb0';
    ctx.fillRect(23, 155, (w - 46) * 0.72, 10);
  } else if (variant === 1) {
    // Sine wave / telemetry bars
    ctx.strokeStyle = '#82ffc4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 22; x <= w - 22; x += 6) {
      const t = (x - 22) / (w - 44);
      const y = 86 + Math.sin(t * Math.PI * 3.5) * 24 + Math.cos(t * Math.PI * 7) * 8;
      if (x === 22) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Mini telemetry bar chart below
    const heights = [26, 42, 32, 48, 22, 38, 44, 30];
    heights.forEach((bh, i) => {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 255, 175, 0.85)' : 'rgba(54, 225, 140, 0.65)';
      ctx.fillRect(22 + i * 27, 170 - bh, 18, bh);
    });
  } else {
    // Logic node graph
    const nodes: Array<[number, number]> = [
      [54, 74],
      [128, 60],
      [200, 82],
      [88, 138],
      [168, 144],
    ];
    const edges: Array<[number, number]> = [
      [0, 1],
      [1, 2],
      [0, 3],
      [1, 3],
      [1, 4],
      [2, 4],
      [3, 4],
    ];
    ctx.strokeStyle = 'rgba(92, 255, 175, 0.72)';
    ctx.lineWidth = 2.5;
    for (const [a, b] of edges) {
      ctx.beginPath();
      ctx.moveTo(nodes[a][0], nodes[a][1]);
      ctx.lineTo(nodes[b][0], nodes[b][1]);
      ctx.stroke();
    }
    for (const [nx, ny] of nodes) {
      ctx.fillStyle = '#0c2e24';
      ctx.beginPath();
      ctx.arc(nx, ny, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9dffcc';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#c8ffe4';
      ctx.beginPath();
      ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

/**
 * Builds the 3 glowing holographic emerald panels that circle Reaper Bot during the "Think" emote.
 */
export function createHoloPanelsSystem(): HoloPanelsSystem {
  const group = new THREE.Group();
  group.name = 'ThinkHoloPanels';
  group.visible = false;

  const panels: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    geo: THREE.PlaneGeometry;
    tex: THREE.CanvasTexture;
    phaseOffset: number;
    yOffset: number;
  }> = [];

  for (let i = 0; i < 3; i++) {
    const tex = createHoloCardTexture(i as 0 | 1 | 2);
    const geo = new THREE.PlaneGeometry(0.76, 0.56);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `HoloPanel_${i}`;
    group.add(mesh);
    panels.push({
      mesh,
      mat,
      geo,
      tex,
      phaseOffset: (i / 3) * Math.PI * 2 + 0.35,
      yOffset: i === 1 ? 0.62 : i === 0 ? 0.28 : 0.88,
    });
  }

  const update: HoloPanelsSystem['update'] = ({
    alpha,
    orbitAngle,
    timeSec,
    camera,
  }) => {
    if (alpha <= 0.005) {
      group.visible = false;
      return;
    }
    group.visible = true;
    const radius = 1.24 + (1 - alpha) * 0.25;

    for (let i = 0; i < panels.length; i++) {
      const p = panels[i];
      const ang = orbitAngle + p.phaseOffset;
      const x = Math.cos(ang) * radius;
      const z = Math.sin(ang) * radius * 0.82;
      const y = p.yOffset + Math.sin(timeSec * 2.8 + i * 2.1) * 0.08;

      p.mesh.position.set(x, y, z);
      // Scale pop-in and gentle billboard alignment toward camera
      const s = 0.65 + 0.35 * alpha;
      p.mesh.scale.set(s, s, s);
      p.mesh.quaternion.copy(camera.quaternion);
      p.mesh.rotateY(Math.sin(ang) * 0.25);
      p.mat.opacity = alpha * 0.92;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      for (const p of panels) {
        p.geo.dispose();
        p.mat.dispose();
        p.tex.dispose();
      }
    },
  };
}
