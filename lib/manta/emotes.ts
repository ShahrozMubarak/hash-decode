import { TAIL_BONE_COUNT, WING_BONE_COUNT } from './geometry';
import { BoneEuler, evaluateGlidePose } from './glide';
import { clamp, lerp, smootherstep } from './math';

export type MantaLoopState = 'Glide' | 'Listen' | 'Speak' | 'Think';
export type MantaReactionName =
  | 'Fly Around'
  | 'Swoop In'
  | 'Barrel Roll'
  | 'Hello'
  | 'Giggle';

export const LOOP_STATES: readonly MantaLoopState[] = [
  'Glide',
  'Listen',
  'Speak',
  'Think',
];

export const REACTION_NAMES: readonly MantaReactionName[] = [
  'Fly Around',
  'Swoop In',
  'Barrel Roll',
  'Hello',
  'Giggle',
];

export const REACTION_DURATIONS: Record<MantaReactionName, number> = {
  'Fly Around': 5.4,
  'Swoop In': 4.6,
  'Barrel Roll': 2.25,
  Hello: 2.2,
  Giggle: 1.65,
};

export interface MantaPose {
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
  eyeLeftOpen: number;
  eyeRightOpen: number;
  lidLeftClosed: boolean;
  lidRightClosed: boolean;
  /** When true, closed eyelids curve joyfully upward (^ ^) for Giggle / happy wink */
  happyLids: boolean;
  /** Optional gaze target override in normalized screen-like coords (used by Think) */
  gazeOverrideX: number;
  gazeOverrideY: number;
  gazeOverrideWeight: number;
  /** 0..1 intensity for Think bubbles */
  thinkIntensity: number;
  /** Continuous phase for staggered 3-bubble appearance in Think */
  thinkTime: number;
  /** 0..1 intensity for Barrel Roll celebration sparkles */
  sparkleIntensity: number;
  /** 0..1 normalized progress for sparkle expansion */
  sparkleProgress: number;
}

/**
 * Evaluates any of the 4 base loop states (Glide, Listen, Speak, Think).
 */
export function evaluateLoopPose(
  state: MantaLoopState,
  timeSeconds: number,
  options?: { flapSpeed?: number; flapAmp?: number },
): MantaPose {
  const base = evaluateGlidePose(timeSeconds, {
    flapSpeed:
      (options?.flapSpeed ?? 1.0) *
      (state === 'Listen' ? 0.78 : state === 'Think' ? 0.72 : state === 'Speak' ? 1.15 : 1.0),
    flapAmp:
      (options?.flapAmp ?? 1.0) *
      (state === 'Listen' ? 0.72 : state === 'Think' ? 0.68 : state === 'Speak' ? 1.08 : 1.0),
  });

  const pose: MantaPose = {
    rootOffsetY: base.rootOffsetY,
    rootOffsetZ: base.rootOffsetZ,
    bodyRotX: base.bodyRotX,
    bodyRotY: base.bodyRotY,
    bodyRotZ: base.bodyRotZ,
    bodyScaleX: base.bodyScaleX,
    bodyScaleY: base.bodyScaleY,
    bodyScaleZ: base.bodyScaleZ,
    wingLeft: base.wingLeft.map((b) => ({ ...b })),
    wingRight: base.wingRight.map((b) => ({ ...b })),
    tail: base.tail.map((b) => ({ ...b })),
    eyeLeftOpen: base.eyeOpenness,
    eyeRightOpen: base.eyeOpenness,
    lidLeftClosed: base.lidsClosed,
    lidRightClosed: base.lidsClosed,
    happyLids: false,
    gazeOverrideX: 0,
    gazeOverrideY: 0,
    gazeOverrideWeight: 0,
    thinkIntensity: 0,
    thinkTime: 0,
    sparkleIntensity: 0,
    sparkleProgress: 0,
  };

  if (state === 'Listen') {
    // Attentive forward lean, curious gentle head tilt, slightly wider alert eyes
    const w = (timeSeconds * Math.PI * 2) / 3.4;
    pose.rootOffsetY += 0.045 + 0.025 * Math.sin(w);
    pose.rootOffsetZ += 0.08;
    pose.bodyRotX += 0.11 + 0.025 * Math.sin(w);
    pose.bodyRotY += 0.05 * Math.sin(w * 0.5);
    pose.bodyRotZ += 0.13 + 0.03 * Math.sin(w);
    if (!pose.lidLeftClosed) {
      pose.eyeLeftOpen = Math.min(1.09, pose.eyeLeftOpen * 1.07);
      pose.eyeRightOpen = Math.min(1.09, pose.eyeRightOpen * 1.07);
    }
  } else if (state === 'Speak') {
    // Expressive friendly conversational nods & buoyant talking cadence
    const w = (timeSeconds * Math.PI * 2) / 2.1;
    const cadence = Math.sin(w) * 0.55 + Math.sin(w * 2.0 + 0.6) * 0.45;
    pose.rootOffsetY += 0.035 * Math.sin(w * 2.0);
    pose.bodyRotX += 0.09 * cadence;
    pose.bodyRotY += 0.06 * Math.sin(w * 0.8);
    pose.bodyRotZ += 0.055 * Math.sin(w + 0.35);
    pose.bodyScaleY += 0.025 * Math.max(0, cadence);
    pose.bodyScaleX -= 0.015 * Math.max(0, cadence);
    // Subtle lively wing gestures synced to cadence
    for (let k = 0; k < WING_BONE_COUNT; k++) {
      const f = k / (WING_BONE_COUNT - 1);
      pose.wingLeft[k].z -= 0.025 * f * cadence;
      pose.wingRight[k].z += 0.025 * f * cadence;
    }
  } else if (state === 'Think') {
    // Emote #6: tilts gently, looks up thoughtfully, 3 small bubbles appear one by one
    const w = (timeSeconds * Math.PI * 2) / 3.8;
    pose.rootOffsetY += 0.055 + 0.02 * Math.sin(w);
    pose.bodyRotX -= 0.12 + 0.025 * Math.sin(w);
    pose.bodyRotY += 0.14 + 0.05 * Math.sin(w);
    pose.bodyRotZ -= 0.15 + 0.03 * Math.cos(w);
    pose.gazeOverrideX = 0.48 + 0.1 * Math.sin(w);
    pose.gazeOverrideY = 0.72 + 0.06 * Math.cos(w);
    pose.gazeOverrideWeight = 0.92;
    pose.thinkIntensity = 1.0;
    pose.thinkTime = timeSeconds;
  }

  return pose;
}

/**
 * Evaluates a one-shot reaction layered cleanly onto a base Glide pose.
 * Strictly guarantees smooth convergence to base pose at progress = 0 and progress = 1.
 */
export function applyReactionToPose(
  basePose: MantaPose,
  reaction: MantaReactionName,
  progress: number,
): MantaPose {
  const u = clamp(progress, 0, 1);
  const pose: MantaPose = {
    ...basePose,
    wingLeft: basePose.wingLeft.map((b) => ({ ...b })),
    wingRight: basePose.wingRight.map((b) => ({ ...b })),
    tail: basePose.tail.map((b) => ({ ...b })),
  };

  // Smooth C2 blend envelope (zero at u=0 and u=1)
  const env = smootherstep(0.0, 0.15, u) * (1 - smootherstep(0.84, 1.0, u));

  if (reaction === 'Barrel Roll') {
    // Emote #4: Full 360° celebratory axial spin with joyous wing beats and sparkles!
    const spinCurve = smootherstep(0.08, 0.88, u);
    const popArc = Math.sin(u * Math.PI);
    pose.rootOffsetY += 0.34 * popArc;
    pose.bodyRotZ += Math.PI * 2 * spinCurve;
    pose.bodyRotX -= 0.14 * popArc;
    pose.bodyScaleX += 0.03 * popArc;
    pose.bodyScaleY += 0.04 * popArc;

    const beat = Math.sin(u * Math.PI * 6);
    for (let k = 0; k < WING_BONE_COUNT; k++) {
      const f = k / (WING_BONE_COUNT - 1);
      const lift = (0.14 + 0.1 * f) * beat * env;
      pose.wingRight[k].z += lift;
      pose.wingLeft[k].z -= lift;
    }
    for (let k = 0; k < TAIL_BONE_COUNT; k++) {
      const f = k / (TAIL_BONE_COUNT - 1);
      pose.tail[k].x += 0.09 * f * Math.sin(u * Math.PI * 6 - k * 0.45) * env;
    }

    // Happy celebratory slight eye squint during peak spin
    pose.eyeLeftOpen = lerp(pose.eyeLeftOpen, 0.82, env * 0.65);
    pose.eyeRightOpen = lerp(pose.eyeRightOpen, 0.82, env * 0.65);
    pose.lidLeftClosed = false;
    pose.lidRightClosed = false;

    // Sparkle burst peaks through the 360° roll
    pose.sparkleIntensity =
      smootherstep(0.06, 0.22, u) * (1 - smootherstep(0.76, 0.98, u));
    pose.sparkleProgress = u;
  } else if (reaction === 'Hello') {
    // Emote #5: Waves one wing (right wing lifts & waves cheerfully) and winks left eye!
    const waveEnv = smootherstep(0.08, 0.24, u) * (1 - smootherstep(0.78, 0.96, u));
    const waveOsc = Math.sin(u * Math.PI * 6.0);

    pose.rootOffsetY += 0.1 * env;
    pose.bodyRotZ += 0.17 * env; // friendly tilt opposite waving wing
    pose.bodyRotY -= 0.09 * env;
    pose.bodyRotX -= 0.05 * env;

    // Right wing lifts high & waves smoothly along the bone chain
    for (let k = 0; k < WING_BONE_COUNT; k++) {
      const f = k / (WING_BONE_COUNT - 1);
      const lift = (0.19 - 0.04 * f) * waveEnv;
      const flutter = (0.04 + 0.13 * f) * waveOsc * waveEnv;
      pose.wingRight[k].z += lift + flutter;
      pose.wingRight[k].x += 0.09 * f * Math.cos(u * Math.PI * 6.0) * waveEnv;
      // Left wing lowers slightly to counterbalance warmly
      pose.wingLeft[k].z += 0.06 * waveEnv;
    }

    // Playful wink on left eye while right eye stays bright & open
    const winkEnv =
      smootherstep(0.14, 0.28, u) * (1 - smootherstep(0.68, 0.84, u));
    pose.lidRightClosed = false;
    pose.eyeRightOpen = 1.0 + 0.06 * waveEnv;
    if (winkEnv > 0.45) {
      pose.lidLeftClosed = true;
      pose.happyLids = true;
      pose.eyeLeftOpen = 0.05;
    } else {
      pose.lidLeftClosed = false;
      pose.eyeLeftOpen = 1.0 - 0.6 * winkEnv;
    }
  } else if (reaction === 'Giggle') {
    // Emote #7: Squishes playfully, happy closed eyes (^ ^), quick wing flutters!
    const squishPulse = Math.sin(u * Math.PI * 6.0);
    const bounce = Math.abs(Math.sin(u * Math.PI * 3.0));

    pose.rootOffsetY += 0.14 * bounce * env;
    pose.bodyRotZ += 0.095 * squishPulse * env;
    pose.bodyRotX -= 0.07 * bounce * env;

    // Adorable plush squash-and-stretch squish
    const squish = Math.sin(u * Math.PI * 6.0 - 0.4) * env;
    pose.bodyScaleX *= 1.0 + 0.11 * env - 0.07 * squish;
    pose.bodyScaleY *= 1.0 - 0.1 * env + 0.1 * squish;
    pose.bodyScaleZ *= 1.0 + 0.08 * env - 0.05 * squish;

    // Quick joyful wing flutters propagating along both wing chains
    for (let k = 0; k < WING_BONE_COUNT; k++) {
      const f = k / (WING_BONE_COUNT - 1);
      const flutter =
        (0.09 + 0.14 * f) * Math.sin(u * Math.PI * 10.0 - k * 0.42) * env;
      pose.wingRight[k].z += 0.08 * env + flutter;
      pose.wingLeft[k].z -= 0.08 * env + flutter;
    }
    for (let k = 0; k < TAIL_BONE_COUNT; k++) {
      const f = k / (TAIL_BONE_COUNT - 1);
      pose.tail[k].y +=
        (0.06 + 0.1 * f) * Math.sin(u * Math.PI * 8.0 - k * 0.4) * env;
    }

    // Happy closed smiling eyes (^ ^) throughout the giggle
    if (env > 0.32) {
      pose.lidLeftClosed = true;
      pose.lidRightClosed = true;
      pose.happyLids = true;
      pose.eyeLeftOpen = 0.05;
      pose.eyeRightOpen = 0.05;
    } else {
      pose.lidLeftClosed = false;
      pose.lidRightClosed = false;
    }
  }

  return pose;
}

/**
 * Smoothly blends two MantaPoses by factor alpha in [0, 1] for seamless state transitions.
 */
export function blendMantaPoses(
  from: MantaPose,
  to: MantaPose,
  alpha: number,
): MantaPose {
  const a = clamp(alpha, 0, 1);
  if (a <= 0.0001) return from;
  if (a >= 0.9999) return to;

  const wingLeft: BoneEuler[] = new Array(WING_BONE_COUNT);
  const wingRight: BoneEuler[] = new Array(WING_BONE_COUNT);
  for (let k = 0; k < WING_BONE_COUNT; k++) {
    wingLeft[k] = {
      x: lerp(from.wingLeft[k].x, to.wingLeft[k].x, a),
      y: lerp(from.wingLeft[k].y, to.wingLeft[k].y, a),
      z: lerp(from.wingLeft[k].z, to.wingLeft[k].z, a),
    };
    wingRight[k] = {
      x: lerp(from.wingRight[k].x, to.wingRight[k].x, a),
      y: lerp(from.wingRight[k].y, to.wingRight[k].y, a),
      z: lerp(from.wingRight[k].z, to.wingRight[k].z, a),
    };
  }

  const tail: BoneEuler[] = new Array(TAIL_BONE_COUNT);
  for (let k = 0; k < TAIL_BONE_COUNT; k++) {
    tail[k] = {
      x: lerp(from.tail[k].x, to.tail[k].x, a),
      y: lerp(from.tail[k].y, to.tail[k].y, a),
      z: lerp(from.tail[k].z, to.tail[k].z, a),
    };
  }

  return {
    rootOffsetY: lerp(from.rootOffsetY, to.rootOffsetY, a),
    rootOffsetZ: lerp(from.rootOffsetZ, to.rootOffsetZ, a),
    bodyRotX: lerp(from.bodyRotX, to.bodyRotX, a),
    bodyRotY: lerp(from.bodyRotY, to.bodyRotY, a),
    bodyRotZ: lerp(from.bodyRotZ, to.bodyRotZ, a),
    bodyScaleX: lerp(from.bodyScaleX, to.bodyScaleX, a),
    bodyScaleY: lerp(from.bodyScaleY, to.bodyScaleY, a),
    bodyScaleZ: lerp(from.bodyScaleZ, to.bodyScaleZ, a),
    wingLeft,
    wingRight,
    tail,
    eyeLeftOpen: lerp(from.eyeLeftOpen, to.eyeLeftOpen, a),
    eyeRightOpen: lerp(from.eyeRightOpen, to.eyeRightOpen, a),
    lidLeftClosed: a >= 0.5 ? to.lidLeftClosed : from.lidLeftClosed,
    lidRightClosed: a >= 0.5 ? to.lidRightClosed : from.lidRightClosed,
    happyLids: a >= 0.5 ? to.happyLids : from.happyLids,
    gazeOverrideX: lerp(from.gazeOverrideX, to.gazeOverrideX, a),
    gazeOverrideY: lerp(from.gazeOverrideY, to.gazeOverrideY, a),
    gazeOverrideWeight: lerp(from.gazeOverrideWeight, to.gazeOverrideWeight, a),
    thinkIntensity: lerp(from.thinkIntensity, to.thinkIntensity, a),
    thinkTime: to.thinkTime,
    sparkleIntensity: lerp(from.sparkleIntensity, to.sparkleIntensity, a),
    sparkleProgress: to.sparkleProgress,
  };
}
