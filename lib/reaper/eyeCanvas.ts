import * as THREE from 'three';
import { clamp } from './math';
import type { EyeShape } from './life';

export interface EyeCanvasController {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  render: (params: {
    timeSec: number;
    shape: EyeShape;
    openness: number;
    opennessLeft?: number | null;
    opennessRight?: number | null;
    gazeX: number;
    gazeY: number;
    glitchIntensity?: number;
    rebootProgress?: number;
    reducedMotion?: boolean;
  }) => void;
  dispose: () => void;
}

const CODE_LINES = [
  '01101001 10110010 0101',
  'fn reap(soul) => ok();',
  '0x4F 0xA2 :: SYNC 100%',
  'if (bug) slice(0x01);',
  '10010110 01101100 1101',
  'const ptr = &void[0];',
  'λ> await harvest(pid);',
  '00110101 11001010 0110',
  'return 0x00; // alive',
  'sys.tick(dt) -> 60fps',
  '11010011 00101101 1010',
  'let hex = 0x42FFA0u32;',
  'while(float){ripple()}',
  '01011100 10100110 0011',
  'exec::kernel::reaper()',
  '10110100 01001011 1110',
];

function traceHeartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) {
  ctx.beginPath();
  const topY = cy - ry * 0.28;
  ctx.moveTo(cx, cy + ry * 0.88);
  ctx.bezierCurveTo(
    cx - rx * 1.25,
    cy + ry * 0.25,
    cx - rx * 1.15,
    cy - ry * 0.88,
    cx,
    topY,
  );
  ctx.bezierCurveTo(
    cx + rx * 1.15,
    cy - ry * 0.88,
    cx + rx * 1.25,
    cy + ry * 0.25,
    cx,
    cy + ry * 0.88,
  );
  ctx.closePath();
}

function traceCrossPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) {
  const armW = rx * 0.34;
  const diagX = rx * 0.92;
  const diagY = ry * 0.82;
  ctx.beginPath();
  const angle1 = Math.atan2(diagY, diagX);
  const nx1 = -Math.sin(angle1) * armW;
  const ny1 = Math.cos(angle1) * armW;
  ctx.moveTo(cx - diagX + nx1, cy - diagY + ny1);
  ctx.lineTo(cx + diagX + nx1, cy + diagY + ny1);
  ctx.lineTo(cx + diagX - nx1, cy + diagY - ny1);
  ctx.lineTo(cx - diagX - nx1, cy - diagY - ny1);
  ctx.closePath();

  const angle2 = Math.atan2(-diagY, diagX);
  const nx2 = -Math.sin(angle2) * armW;
  const ny2 = Math.cos(angle2) * armW;
  ctx.moveTo(cx - diagX + nx2, cy + diagY + ny2);
  ctx.lineTo(cx + diagX + nx2, cy - diagY + ny2);
  ctx.lineTo(cx + diagX - nx2, cy - diagY - ny2);
  ctx.lineTo(cx - diagX - nx2, cy + diagY - ny2);
  ctx.closePath();
}

function traceSingleEyeShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  shape: EyeShape,
  side: -1 | 1,
  openness: number,
  timeSec: number,
) {
  const effRy = Math.max(4.5, ry * openness);

  if (shape === 'normal') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, effRy, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === 'happy') {
    const archH = Math.max(8, ry * 0.68 * openness);
    const thick = Math.max(6, rx * 0.42);
    ctx.beginPath();
    ctx.moveTo(cx - rx * 1.08, cy + archH * 0.35);
    ctx.quadraticCurveTo(cx, cy - archH * 1.15, cx + rx * 1.08, cy + archH * 0.35);
    ctx.quadraticCurveTo(
      cx + rx * 0.92,
      cy + archH * 0.52,
      cx + rx * 0.72,
      cy + archH * 0.38,
    );
    ctx.quadraticCurveTo(
      cx,
      cy - archH * 1.15 + thick * 1.35,
      cx - rx * 0.72,
      cy + archH * 0.38,
    );
    ctx.quadraticCurveTo(
      cx - rx * 0.92,
      cy + archH * 0.52,
      cx - rx * 1.08,
      cy + archH * 0.35,
    );
    ctx.closePath();
    return;
  }

  if (shape === 'angry') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.04, effRy, 0, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    const browSlope = side === -1 ? 0.58 : -0.58;
    const browCenterY = cy - effRy * 0.24;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 1.4, browCenterY - browSlope * rx * 1.4);
    ctx.lineTo(cx + rx * 1.4, browCenterY + browSlope * rx * 1.4);
    ctx.lineTo(cx + rx * 1.4, cy + effRy * 1.3);
    ctx.lineTo(cx - rx * 1.4, cy + effRy * 1.3);
    ctx.closePath();
    return;
  }

  if (shape === 'x') {
    traceCrossPath(ctx, cx, cy, rx * 1.02, Math.max(10, ry * 0.72 * openness));
    return;
  }

  if (shape === 'heart') {
    traceHeartPath(ctx, cx, cy + 4, rx * 1.05, Math.max(12, ry * 0.84 * openness));
    return;
  }

  // 'loading': segmented rotating futuristic terminal spinner ring
  const ringR = Math.min(rx * 1.05, ry * 0.62);
  const innerR = ringR * 0.54;
  const segCount = 6;
  const spin = timeSec * 2.8 * (side === -1 ? 1 : -1);
  ctx.beginPath();
  for (let s = 0; s < segCount; s++) {
    const a0 = spin + (s / segCount) * Math.PI * 2;
    const a1 = a0 + ((Math.PI * 2) / segCount) * 0.64;
    ctx.moveTo(cx + Math.cos(a0) * ringR, cy + Math.sin(a0) * ringR);
    ctx.arc(cx, cy, ringR, a0, a1, false);
    ctx.lineTo(cx + Math.cos(a1) * innerR, cy + Math.sin(a1) * innerR);
    ctx.arc(cx, cy, innerR, a1, a0, true);
    ctx.closePath();
  }
}

/**
 * Creates a live 512×512 HTML5 CanvasTexture for Reaper Bot's black face screen
 * featuring scrolling code eyes, independent left/right blink/wink openness,
 * cursor-following gaze offset, switchable shapes, and Error glitch / reboot screens.
 */
export function createEyeCanvasController(resolution: 256 | 512 = 512, ice = false): EyeCanvasController {
  const tint = (original:string,slate:string) => ice ? slate : original;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = resolution;
  canvas.height = resolution;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(resolution / size, resolution / size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const render: EyeCanvasController['render'] = ({
    timeSec,
    shape,
    openness,
    opennessLeft,
    opennessRight,
    gazeX,
    gazeY,
    glitchIntensity = 0,
    rebootProgress = -1,
    reducedMotion = false,
  }) => {
    const openL = clamp(opennessLeft ?? openness, 0.05, 1);
    const openR = clamp(opennessRight ?? openness, 0.05, 1);
    const gx = clamp(gazeX, -1, 1);
    const gy = clamp(gazeY, -1, 1);
    const glitch = clamp(glitchIntensity, 0, 1);

    // 1. Pitch-black glossy visor base
    ctx.fillStyle = tint('#040809','#171d24');
    ctx.fillRect(0, 0, size, size);

    // Special Error Reboot sequence screen (rebootProgress in [0..1])
    if (rebootProgress >= 0) {
      const p = clamp(rebootProgress, 0, 1);
      // Soft faint terminal glow
      const glow = ctx.createRadialGradient(256, 256, 16, 256, 256, 190);
      glow.addColorStop(0, tint('rgba(38, 255, 145, 0.16)','rgba(191, 227, 242, 0.055)'));
      glow.addColorStop(1, tint('rgba(4, 8, 9, 0)','rgba(23, 29, 36, 0)'));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      // Horizontal CRT scan sweep
      const scanY = 120 + p * 270;
      ctx.fillStyle = tint('rgba(110, 255, 185, 0.25)','rgba(191, 227, 242, 0.15)');
      ctx.fillRect(96, scanY, 320, 4);

      // Reboot header + progress bar
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = tint('#8cffc2','#bfe3f2');
      ctx.fillText('SYS::REBOOT', 256, 224);

      const barX = 148;
      const barY = 254;
      const barW = 216;
      const barH = 22;
      ctx.strokeStyle = tint('#52ffa6','#9dc8dd');
      ctx.lineWidth = 3;
      ctx.strokeRect(barX, barY, barW, barH);
      ctx.fillStyle = tint('#52ffa6','#9dc8dd');
      ctx.fillRect(barX + 4, barY + 4, (barW - 8) * p, barH - 8);

      ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = tint('rgba(175, 255, 215, 0.82)','rgba(213, 238, 249, 0.82)');
      ctx.fillText(`${Math.round(p * 100)}% // OK`, 256, 300);

      texture.needsUpdate = true;
      return;
    }

    // Eye centers on the 512×512 visor canvas
    const glitchShiftX =
      glitch > 0 ? Math.sin(timeSec * 92) * 18 * glitch : 0;
    const shiftX = gx * 42 + glitchShiftX;
    const shiftY = -gy * 32;
    const leftX = 186 + shiftX;
    const rightX = 326 + shiftX;
    const eyeY = 248 + shiftY;
    const eyeRx = 52;
    const eyeRy = 114;

    // 2. Soft phosphor halo radiating onto the dark glass visor behind each eye
    const isErrorGlitch = glitch > 0.2 && shape === 'x';
    const drawHalo = (cx: number, cy: number) => {
      const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 150);
      if (isErrorGlitch) {
        grad.addColorStop(0, 'rgba(255, 92, 118, 0.30)');
        grad.addColorStop(0.5, tint('rgba(42, 255, 148, 0.14)','rgba(191, 227, 242, 0.045)'));
      } else {
        grad.addColorStop(0, tint('rgba(42, 255, 148, 0.26)','rgba(191, 227, 242, 0.07)'));
        grad.addColorStop(0.5, tint('rgba(18, 130, 74, 0.10)','rgba(112, 151, 171, 0.04)'));
      }
      grad.addColorStop(1, tint('rgba(4, 8, 9, 0)','rgba(23, 29, 36, 0)'));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    };
    drawHalo(leftX, eyeY);
    drawHalo(rightX, eyeY);

    // 3. Render both eyes clipped cleanly to their active shape with live scrolling code inside
    const scrollPx = reducedMotion ? 0 : (timeSec * 36) % (CODE_LINES.length * 16);

    const drawEye = (cx: number, cy: number, side: -1 | 1, eyeOpen: number) => {
      ctx.save();
      const tilt = shape === 'normal' ? side * -0.025 : 0;
      if (tilt !== 0) {
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.translate(-cx, -cy);
      }

      traceSingleEyeShape(
        ctx,
        cx,
        cy,
        eyeRx,
        eyeRy,
        shape,
        side,
        eyeOpen,
        reducedMotion ? 0 : timeSec,
      );

      // Luminous emerald-mint interior gradient (flashes crisp coral-mint during Error glitch!)
      const fillGrad = ctx.createRadialGradient(
        cx,
        cy - 10,
        8,
        cx,
        cy,
        eyeRy * 1.15,
      );
      if (isErrorGlitch && Math.sin(timeSec * 55) > -0.25) {
        fillGrad.addColorStop(0, '#ffd4db');
        fillGrad.addColorStop(0.55, '#ff5978');
        fillGrad.addColorStop(1, '#c42449');
      } else {
        fillGrad.addColorStop(0, tint('#78ffba','#d7edf5'));
        fillGrad.addColorStop(0.58, tint('#28eb82','#bfe3f2'));
        fillGrad.addColorStop(1, tint('#0fa656','#7097ab'));
      }
      ctx.fillStyle = fillGrad;
      ctx.fill();

      ctx.clip();

      // Subtle dark CRT scanline bars
      ctx.fillStyle = tint('rgba(2, 24, 14, 0.28)','rgba(23, 29, 36, 0.20)');
      for (let y = cy - eyeRy - 10; y < cy + eyeRy + 10; y += 6) {
        ctx.fillRect(cx - eyeRx - 20, y, (eyeRx + 20) * 2, 2.2);
      }

      // Scrolling glowing monospace code stream
      ctx.font =
        '700 13px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const lineH = 16;
      const startY = cy - eyeRy - 18 - (scrollPx % lineH);
      const baseLineIdx = Math.floor(scrollPx / lineH);

      for (let row = 0; row < 18; row++) {
        const lineIdx =
          ((baseLineIdx + row + (side === 1 ? 5 : 0)) % CODE_LINES.length +
            CODE_LINES.length) %
          CODE_LINES.length;
        const yPos = startY + row * lineH;
        ctx.fillStyle =
          row % 3 === 0 ? tint('rgba(232, 255, 244, 0.92)','rgba(236, 248, 252, 0.85)') : tint('rgba(182, 255, 218, 0.78)','rgba(207, 235, 247, 0.72)');
        ctx.fillText(CODE_LINES[lineIdx], cx - eyeRx - 6, yPos);
        if ((lineIdx + row) % 4 === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillRect(cx - eyeRx + ((lineIdx * 17) % 52), yPos + 3, 28, 8);
        }
      }

      // Glossy top sheen
      const sheenGrad = ctx.createLinearGradient(cx, cy - eyeRy, cx, cy + eyeRy);
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
      sheenGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.0)');
      sheenGrad.addColorStop(1, tint('rgba(0, 35, 18, 0.22)','rgba(23, 29, 36, 0.18)'));
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(
        cx - eyeRx - 20,
        cy - eyeRy - 20,
        (eyeRx + 20) * 2,
        (eyeRy + 20) * 2,
      );
      ctx.restore();

      // Subtle crisp neon rim stroke
      ctx.save();
      if (tilt !== 0) {
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.translate(-cx, -cy);
      }
      if (shape !== 'angry') {
        traceSingleEyeShape(
          ctx,
          cx,
          cy,
          eyeRx,
          eyeRy,
          shape,
          side,
          eyeOpen,
          reducedMotion ? 0 : timeSec,
        );
        ctx.strokeStyle = isErrorGlitch
          ? 'rgba(255, 185, 198, 0.8)'
          : tint('rgba(155, 255, 206, 0.65)','rgba(191, 227, 242, 0.5)');
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    };

    drawEye(leftX, eyeY, -1, openL);
    drawEye(rightX, eyeY, 1, openR);

    // 4. Digital glitch horizontal tear bars when Error glitch is active
    if (glitch > 0.05) {
      const sliceCount = 5;
      for (let s = 0; s < sliceCount; s++) {
        const hash = Math.abs(Math.sin(timeSec * 37.3 + s * 19.7) * 43758.5) % 1;
        const sy = 120 + hash * 260;
        const sh = 6 + (s % 3) * 5;
        const dx = (Math.sin(timeSec * 83 + s * 7.1) > 0 ? 1 : -1) * (14 + s * 8) * glitch;
        ctx.fillStyle =
          s % 2 === 0
            ? `rgba(82, 255, 175, ${0.42 * glitch})`
            : `rgba(255, 82, 118, ${0.38 * glitch})`;
        ctx.fillRect(104 + dx, sy, 304, sh);
      }
    }

    // 5. Subtle faint visor glass curvature sheen
    const glassSheen = ctx.createLinearGradient(80, 60, 260, 260);
    glassSheen.addColorStop(0, tint('rgba(130, 255, 195, 0.055)','rgba(191, 227, 242, 0.035)'));
    glassSheen.addColorStop(0.6, tint('rgba(130, 255, 195, 0)','rgba(191, 227, 242, 0)'));
    ctx.fillStyle = glassSheen;
    ctx.fillRect(0, 0, size, size);

    texture.needsUpdate = true;
  };

  render({ timeSec: 0, shape: 'normal', openness: 1, gazeX: 0, gazeY: 0 });

  return {
    canvas,
    texture,
    render,
    dispose: () => {
      texture.dispose();
    },
  };
}
