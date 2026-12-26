import { clamp, lerp } from './math';
import {
  ALL_EMOTES,
  createNeutralEmoteOverride,
  type EmoteName,
  type EmotePoseOverride,
} from './emotes';

/**
 * Resolves flexible user/API emote names (camelCase, kebab-case, snake_case, spaced, lowercase)
 * to a canonical EmoteName. Returns null if unrecognized.
 */
export function resolveEmoteName(input: string): EmoteName | null {
  if (!input || typeof input !== 'string') return null;
  const cleaned = input.trim().toLowerCase().replace(/[\s_-]+/g, '');
  for (const meta of ALL_EMOTES) {
    if (meta.key.toLowerCase() === cleaned) return meta.key;
    if (meta.label.toLowerCase().replace(/[\s_-]+/g, '') === cleaned) {
      return meta.key;
    }
  }
  return null;
}

const TAP_REACTIONS: ReadonlyArray<EmoteName> = [
  'laugh',
  'hello',
  'scytheSpin',
  'bugHunt',
  'error',
];

/**
 * Picks a playful reaction emote when the user taps directly on Reaper Bot via raycasting.
 */
export function pickTapReaction(tapCount: number): EmoteName {
  const idx = Math.abs(Math.floor(tapCount)) % TAP_REACTIONS.length;
  return TAP_REACTIONS[idx];
}

/**
 * Linearly blends all numeric pose channels between `from` and `to` by factor `t` in [0, 1],
 * keeping discrete VFX/visibility/eye flags taken cleanly from `to`.
 * Ensures smooth, pop-free transitions when interrupting an emote or blending back into idle.
 */
export function blendEmoteOverrides(
  from: EmotePoseOverride,
  to: EmotePoseOverride,
  tRaw: number,
  target: EmotePoseOverride = createNeutralEmoteOverride(),
): EmotePoseOverride {
  const t = clamp(tRaw, 0, 1);
  // Smooth cubic ease-out curve for crisp yet buttery transitions
  const k = 1 - Math.pow(1 - t, 3);

  target.active = to.active;
  target.progress = to.progress;
  target.rootX = lerp(from.rootX, to.rootX, k);
  target.rootY = lerp(from.rootY, to.rootY, k);
  target.rootZ = lerp(from.rootZ, to.rootZ, k);
  target.rootRotX = lerp(from.rootRotX, to.rootRotX, k);
  target.rootRotY = lerp(from.rootRotY, to.rootRotY, k);
  target.rootRotZ = lerp(from.rootRotZ, to.rootRotZ, k);
  target.rootScale = lerp(from.rootScale, to.rootScale, k);
  target.rigVisible = to.rigVisible;

  target.bodyX = lerp(from.bodyX, to.bodyX, k);
  target.bodyY = lerp(from.bodyY, to.bodyY, k);
  target.bodyZ = lerp(from.bodyZ, to.bodyZ, k);
  target.bodyPitch = lerp(from.bodyPitch, to.bodyPitch, k);
  target.bodyYaw = lerp(from.bodyYaw, to.bodyYaw, k);
  target.bodyRoll = lerp(from.bodyRoll, to.bodyRoll, k);
  target.bodyScaleX = lerp(from.bodyScaleX, to.bodyScaleX, k);
  target.bodyScaleY = lerp(from.bodyScaleY, to.bodyScaleY, k);

  target.hoodY = lerp(from.hoodY, to.hoodY, k);
  target.hoodPitch = lerp(from.hoodPitch, to.hoodPitch, k);
  target.hoodYaw = lerp(from.hoodYaw, to.hoodYaw, k);
  target.hoodRoll = lerp(from.hoodRoll, to.hoodRoll, k);

  target.cloakRoll = lerp(from.cloakRoll, to.cloakRoll, k);
  target.cloakYaw = lerp(from.cloakYaw, to.cloakYaw, k);
  target.cloakRippleBoost = lerp(from.cloakRippleBoost, to.cloakRippleBoost, k);
  target.cloakStreamX = lerp(from.cloakStreamX, to.cloakStreamX, k);
  target.cloakStreamY = lerp(from.cloakStreamY, to.cloakStreamY, k);
  target.cloakStreamZ = lerp(from.cloakStreamZ, to.cloakStreamZ, k);

  target.handLeftX = lerp(from.handLeftX, to.handLeftX, k);
  target.handLeftY = lerp(from.handLeftY, to.handLeftY, k);
  target.handLeftZ = lerp(from.handLeftZ, to.handLeftZ, k);
  target.handLeftRotZ = lerp(from.handLeftRotZ, to.handLeftRotZ, k);
  target.handRightX = lerp(from.handRightX, to.handRightX, k);
  target.handRightY = lerp(from.handRightY, to.handRightY, k);
  target.handRightZ = lerp(from.handRightZ, to.handRightZ, k);
  target.handRightRotZ = lerp(from.handRightRotZ, to.handRightRotZ, k);

  target.scytheX = lerp(from.scytheX, to.scytheX, k);
  target.scytheY = lerp(from.scytheY, to.scytheY, k);
  target.scytheZ = lerp(from.scytheZ, to.scytheZ, k);
  target.scytheRotX = lerp(from.scytheRotX, to.scytheRotX, k);
  target.scytheRotY = lerp(from.scytheRotY, to.scytheRotY, k);
  target.scytheRotZ = lerp(from.scytheRotZ, to.scytheRotZ, k);
  target.scytheOrbitMix = lerp(from.scytheOrbitMix, to.scytheOrbitMix, k);
  target.scytheOrbitAngle = to.scytheOrbitAngle;
  target.scytheOrbitRadius = lerp(from.scytheOrbitRadius, to.scytheOrbitRadius, k);
  target.scytheTrailAlpha = lerp(from.scytheTrailAlpha, to.scytheTrailAlpha, k);

  target.eyeShapeOverride = to.eyeShapeOverride;
  target.opennessLeft = to.opennessLeft;
  target.opennessRight = to.opennessRight;
  target.gazeOverrideX = to.gazeOverrideX;
  target.gazeOverrideY = to.gazeOverrideY;
  target.glitchIntensity = lerp(from.glitchIntensity, to.glitchIntensity, k);
  target.rebootProgress = to.rebootProgress;
  target.holoAlpha = lerp(from.holoAlpha, to.holoAlpha, k);
  target.holoOrbitAngle = to.holoOrbitAngle;

  target.vfxCubes = to.vfxCubes;
  target.vfxPortal = to.vfxPortal;
  target.vfxBug = to.vfxBug;
  target.vfxSoulTrail = to.vfxSoulTrail;

  return target;
}

export interface EmoteBlenderState {
  snapshot: EmotePoseOverride;
  output: EmotePoseOverride;
  blendElapsed: number;
  blendDuration: number;
  lastEmoteKey: EmoteName | null;
}

export function createEmoteBlender(): EmoteBlenderState {
  return {
    snapshot: createNeutralEmoteOverride(),
    output: createNeutralEmoteOverride(),
    blendElapsed: 1,
    blendDuration: 0.24,
    lastEmoteKey: null,
  };
}

/**
 * Smoothly blends emote switches and emote-to-idle exits with zero visual pops.
 */
export function stepEmoteBlender(
  blender: EmoteBlenderState,
  targetPose: EmotePoseOverride,
  dt: number,
  reducedMotion = false,
): EmotePoseOverride {
  const safeDt = clamp(dt, 0, 0.1);
  if (targetPose.active !== blender.lastEmoteKey) {
    // Capture current blended output as the blend-from snapshot!
    Object.assign(blender.snapshot, blender.output);
    blender.lastEmoteKey = targetPose.active;
    blender.blendElapsed = 0;
    blender.blendDuration = reducedMotion ? 0.12 : 0.24;
  }

  if (blender.blendElapsed < blender.blendDuration) {
    blender.blendElapsed = Math.min(
      blender.blendDuration,
      blender.blendElapsed + safeDt,
    );
    const t = blender.blendElapsed / blender.blendDuration;
    return blendEmoteOverrides(blender.snapshot, targetPose, t, blender.output);
  }

  Object.assign(blender.output, targetPose);
  return blender.output;
}
