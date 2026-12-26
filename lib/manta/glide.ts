import { TAIL_BONE_COUNT, WING_BONE_COUNT } from './geometry';

export interface BoneEuler {
  x: number;
  y: number;
  z: number;
}

export interface GlidePose {
  rootOffsetY: number;
  rootOffsetZ: number;
  bodyRotX: number;
  bodyRotY: number;
  bodyRotZ: number;
  bodyScaleX: number;
  bodyScaleY: number;
  bodyScaleZ: number;
  wingLeft: BoneEuler[];
  wingRight: BoneEuler[];
  tail: BoneEuler[];
  /** 1 = fully open eye, near 0 = closed blink */
  eyeOpenness: number;
  /** true when eyelid curve should swap in (matching octo.py threshold < 0.38) */
  lidsClosed: boolean;
}

export const GLIDE_PERIOD_SECONDS = 4.2;

/**
 * Pure, deterministic kinematic evaluator for the Glide idle loop.
 * Produces a strictly periodic pose: evaluateGlidePose(t) === evaluateGlidePose(t + GLIDE_PERIOD_SECONDS).
 * Features:
 * - Slow graceful wingbeats propagating in a wave from shoulder to curled tip
 * - Gentle vertical bobbing lagged slightly behind the downstroke for buoyancy
 * - Long thin tail following in a delayed hydrodynamic wave + subtle horizontal sway
 * - Natural periodic blink matching Octo-Silk's Gaussian blink envelope
 */
export function evaluateGlidePose(
  timeSeconds: number,
  options?: { flapSpeed?: number; flapAmp?: number; forceBlink?: boolean },
): GlidePose {
  const period = GLIDE_PERIOD_SECONDS;
  const flapSpeed = options?.flapSpeed ?? 1.0;
  const flapAmp = options?.flapAmp ?? 1.0;

  const tMod = ((timeSeconds % period) + period) % period;
  const u = tMod / period;
  const w = 2 * Math.PI * u * flapSpeed;

  // Gentle vertical floating bob (lags wingbeat slightly for natural lift feel)
  const rootOffsetY = 0.072 * Math.sin(w - 0.65);
  const rootOffsetZ = 0.022 * Math.cos(w - 0.3);

  // Subtle hovering pitch & breathing sway (base slight nose-up tilt is applied on mount)
  const bodyRotX = -0.048 * Math.sin(w - 0.95);
  const bodyRotY = 0.032 * Math.sin(w * 0.5);
  const bodyRotZ = 0.024 * Math.sin(w + 0.4);

  // Soft plush squash-and-stretch breathing (subtle, matching octo.py)
  const breath = Math.sin(w);
  const bodyScaleX = 1.0 - 0.012 * breath;
  const bodyScaleY = 1.0 + 0.018 * breath;
  const bodyScaleZ = 1.0 - 0.01 * breath;

  // Wing bone chains: traveling sinusoidal wave from shoulder (k=0) to tip (k=5)
  const wingLeft: BoneEuler[] = new Array(WING_BONE_COUNT);
  const wingRight: BoneEuler[] = new Array(WING_BONE_COUNT);

  for (let k = 0; k < WING_BONE_COUNT; k++) {
    const frac = k / (WING_BONE_COUNT - 1);
    // Phase lag increases along the wing so motion ripples smoothly from body to tip
    const phase = w - k * 0.46;
    // Amplitude starts gentle at shoulder and curls expressively toward soft tips
    const zAmp = (0.082 + 0.075 * Math.pow(frac, 1.35)) * flapAmp;
    // Subtle chordwise feathering twist (pitch around X) synced 90deg off flap for aquatic grace
    const xTwist = (0.026 + 0.032 * frac) * Math.cos(phase) * flapAmp;
    // Slight natural upward lift bias at tips during glide
    const curlBias = 0.014 * frac;
    const flapAngle = zAmp * Math.sin(phase) + curlBias;

    // Right wing (+X): positive Z rotation lifts wing upward
    wingRight[k] = {
      x: xTwist,
      y: 0.012 * frac * Math.sin(phase + 0.5),
      z: flapAngle,
    };
    // Left wing (-X): negative Z rotation lifts wing upward (exact mirror symmetry)
    wingLeft[k] = {
      x: xTwist,
      y: -0.012 * frac * Math.sin(phase + 0.5),
      z: -flapAngle,
    };
  }

  // Tail bone chain: follows body motion with hydrodynamic phase delay
  const tail: BoneEuler[] = new Array(TAIL_BONE_COUNT);
  for (let k = 0; k < TAIL_BONE_COUNT; k++) {
    const frac = k / (TAIL_BONE_COUNT - 1);
    const phase = w - 1.35 - k * 0.42;
    const pitchWave = (0.055 + 0.095 * Math.pow(frac, 1.25)) * Math.sin(phase);
    // Gentle lazy lateral S-curve sway
    const yawWave =
      (0.035 + 0.068 * Math.pow(frac, 1.3)) * Math.sin(w - 0.85 - k * 0.5);
    tail[k] = {
      x: pitchWave,
      y: yawWave,
      z: 0,
    };
  }

  // Crisp natural Gaussian blink once per Glide cycle (matching octo.py: 1 - 0.955 * exp(-((t - 0.69*L)/0.059)^2))
  let eyeOpenness =
    1.0 - 0.96 * Math.exp(-Math.pow((tMod - period * 0.71) / 0.058, 2));
  if (options?.forceBlink) {
    eyeOpenness = 0.04;
  }
  const lidsClosed = eyeOpenness < 0.38;

  return {
    rootOffsetY,
    rootOffsetZ,
    bodyRotX,
    bodyRotY,
    bodyRotZ,
    bodyScaleX,
    bodyScaleY,
    bodyScaleZ,
    wingLeft,
    wingRight,
    tail,
    eyeOpenness,
    lidsClosed,
  };
}
