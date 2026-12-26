import { clamp, lerp, smoothstep } from './math';
import type { EyeShape } from './life';

export type BasicEmoteName = 'hello' | 'think' | 'laugh' | 'error' | 'sleep';
export type AdvancedEmoteName =
  | 'scytheSpin'
  | 'glitchTeleport'
  | 'portalSlash'
  | 'bugHunt'
  | 'soulFly';
export type EmoteName = BasicEmoteName | AdvancedEmoteName;

export interface EmoteMeta<T extends EmoteName = EmoteName> {
  key: T;
  label: string;
  durationSec: number;
}

export const BASIC_EMOTES: ReadonlyArray<EmoteMeta<BasicEmoteName>> = [
  { key: 'hello', label: 'Hello', durationSec: 2.35 },
  { key: 'think', label: 'Think', durationSec: 3.6 },
  { key: 'laugh', label: 'Laugh', durationSec: 2.5 },
  { key: 'error', label: 'Error', durationSec: 2.95 },
  { key: 'sleep', label: 'Sleep', durationSec: 4.1 },
];

export const ADVANCED_EMOTES: ReadonlyArray<EmoteMeta<AdvancedEmoteName>> = [
  { key: 'scytheSpin', label: 'Scythe Spin', durationSec: 2.85 },
  { key: 'glitchTeleport', label: 'Glitch Teleport', durationSec: 3.3 },
  { key: 'portalSlash', label: 'Portal Slash', durationSec: 3.9 },
  { key: 'bugHunt', label: 'Bug Hunt', durationSec: 4.6 },
  { key: 'soulFly', label: 'Soul Fly', durationSec: 3.85 },
];

export const ALL_EMOTES: ReadonlyArray<EmoteMeta> = [
  ...BASIC_EMOTES,
  ...ADVANCED_EMOTES,
];

export interface CubesVfxState {
  active: boolean;
  /** 0 = explode from origin, 0.5 = mid-stream, 1 = reassembled at target */
  streamT: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  scatterAmp: number;
}

export interface PortalVfxState {
  p1Alpha: number;
  p1X: number;
  p1Y: number;
  p1Z: number;
  p2Alpha: number;
  p2X: number;
  p2Y: number;
  p2Z: number;
  slashAlpha: number;
  slashX: number;
  slashY: number;
  slashRotZ: number;
}

export interface BugVfxState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  rotZ: number;
  crawlPhase: number;
  sliced: boolean;
  sliceProgress: number;
  slashAlpha: number;
  slashX: number;
  slashY: number;
  slashRotZ: number;
  celebAlpha: number;
}

export interface SoulTrailVfxState {
  active: boolean;
  alpha: number;
  headX: number;
  headY: number;
  headZ: number;
}

export interface EmotePoseOverride {
  active: EmoteName | null;
  progress: number;
  // Whole-rig world choreography (flights, teleports, portal bursts)
  rootX: number;
  rootY: number;
  rootZ: number;
  rootRotX: number;
  rootRotY: number;
  rootRotZ: number;
  rootScale: number;
  rigVisible: boolean;
  // Local body transforms (additive on top of idle)
  bodyX: number;
  bodyY: number;
  bodyZ: number;
  bodyPitch: number;
  bodyYaw: number;
  bodyRoll: number;
  bodyScaleX: number;
  bodyScaleY: number;
  // Hood transforms (additive)
  hoodY: number;
  hoodPitch: number;
  hoodYaw: number;
  hoodRoll: number;
  // Cloak shake, heightened ripple & directional flight streaming
  cloakRoll: number;
  cloakYaw: number;
  cloakRippleBoost: number;
  cloakStreamX: number;
  cloakStreamY: number;
  cloakStreamZ: number;
  // Gloved hand gestures
  handLeftX: number;
  handLeftY: number;
  handLeftZ: number;
  handLeftRotZ: number;
  handRightX: number;
  handRightY: number;
  handRightZ: number;
  handRightRotZ: number;
  // Scythe overrides + full-body orbit mode for Scythe Spin
  scytheX: number;
  scytheY: number;
  scytheZ: number;
  scytheRotX: number;
  scytheRotY: number;
  scytheRotZ: number;
  scytheOrbitMix: number; // 0 = held in hand, 1 = orbiting around Reaper Bot
  scytheOrbitAngle: number;
  scytheOrbitRadius: number;
  scytheTrailAlpha: number;
  // Eye canvas overrides
  eyeShapeOverride: EyeShape | null;
  opennessLeft: number | null;
  opennessRight: number | null;
  gazeOverrideX: number | null;
  gazeOverrideY: number | null;
  glitchIntensity: number;
  rebootProgress: number;
  // Stage 3 Think holographic panels
  holoAlpha: number;
  holoOrbitAngle: number;
  // Stage 4 Advanced VFX states
  vfxCubes: CubesVfxState;
  vfxPortal: PortalVfxState;
  vfxBug: BugVfxState;
  vfxSoulTrail: SoulTrailVfxState;
}

export interface EmoteControllerState {
  active: EmoteName | null;
  elapsed: number;
  duration: number;
}

export function createEmoteState(): EmoteControllerState {
  return {
    active: null,
    elapsed: 0,
    duration: 0,
  };
}

export function createNeutralEmoteOverride(): EmotePoseOverride {
  return {
    active: null,
    progress: 0,
    rootX: 0,
    rootY: 0,
    rootZ: 0,
    rootRotX: 0,
    rootRotY: 0,
    rootRotZ: 0,
    rootScale: 1,
    rigVisible: true,
    bodyX: 0,
    bodyY: 0,
    bodyZ: 0,
    bodyPitch: 0,
    bodyYaw: 0,
    bodyRoll: 0,
    bodyScaleX: 1,
    bodyScaleY: 1,
    hoodY: 0,
    hoodPitch: 0,
    hoodYaw: 0,
    hoodRoll: 0,
    cloakRoll: 0,
    cloakYaw: 0,
    cloakRippleBoost: 0,
    cloakStreamX: 0,
    cloakStreamY: 0,
    cloakStreamZ: 0,
    handLeftX: 0,
    handLeftY: 0,
    handLeftZ: 0,
    handLeftRotZ: 0,
    handRightX: 0,
    handRightY: 0,
    handRightZ: 0,
    handRightRotZ: 0,
    scytheX: 0,
    scytheY: 0,
    scytheZ: 0,
    scytheRotX: 0,
    scytheRotY: 0,
    scytheRotZ: 0,
    scytheOrbitMix: 0,
    scytheOrbitAngle: 0,
    scytheOrbitRadius: 1.25,
    scytheTrailAlpha: 0,
    eyeShapeOverride: null,
    opennessLeft: null,
    opennessRight: null,
    gazeOverrideX: null,
    gazeOverrideY: null,
    glitchIntensity: 0,
    rebootProgress: -1,
    holoAlpha: 0,
    holoOrbitAngle: 0,
    vfxCubes: {
      active: false,
      streamT: 0,
      fromX: 0,
      fromY: 0,
      toX: 0,
      toY: 0,
      scatterAmp: 0,
    },
    vfxPortal: {
      p1Alpha: 0,
      p1X: 1.3,
      p1Y: 0.25,
      p1Z: 0.2,
      p2Alpha: 0,
      p2X: -0.2,
      p2Y: 0.2,
      p2Z: 1.1,
      slashAlpha: 0,
      slashX: 1.1,
      slashY: 0.25,
      slashRotZ: -0.35,
    },
    vfxBug: {
      active: false,
      x: 2.2,
      y: -0.82,
      z: 0.55,
      rotZ: 0,
      crawlPhase: 0,
      sliced: false,
      sliceProgress: 0,
      slashAlpha: 0,
      slashX: 0,
      slashY: 0,
      slashRotZ: 0,
      celebAlpha: 0,
    },
    vfxSoulTrail: {
      active: false,
      alpha: 0,
      headX: 0,
      headY: 0,
      headZ: 0,
    },
  };
}

export function playEmote(state: EmoteControllerState, name: EmoteName): void {
  const meta = ALL_EMOTES.find((e) => e.key === name);
  if (!meta) return;
  state.active = meta.key;
  state.elapsed = 0;
  state.duration = meta.durationSec;
}

/** Backwards-compatible alias for Stage 3 tests & callers */
export function playBasicEmote(
  state: EmoteControllerState,
  name: BasicEmoteName,
): void {
  playEmote(state, name);
}

export function stopEmote(state: EmoteControllerState): void {
  state.active = null;
  state.elapsed = 0;
  state.duration = 0;
}

export const stopBasicEmote = stopEmote;

/**
 * Evaluates any Stage 3 Basic Emote OR Stage 4 Advanced Emote at normalized progress `u` in [0, 1].
 * Every emote implements anticipation -> action -> follow-through and returns cleanly to idle.
 */
export function evalEmote(
  name: EmoteName,
  uRaw: number,
  reducedMotion = false,
): EmotePoseOverride {
  const u = clamp(uRaw, 0, 1);
  const out = createNeutralEmoteOverride();
  out.active = name;
  out.progress = u;

  const m = reducedMotion ? 0.35 : 1.0;

  // ============================================================
  // STAGE 3: BASIC EMOTES
  // ============================================================
  if (name === 'hello') {
    const antic = Math.sin(clamp(u / 0.16, 0, 1) * Math.PI);
    const tipIn = smoothstep(0.12, 0.32, u);
    const tipOut = 1 - smoothstep(0.68, 0.96, u);
    const tipEnv = tipIn * tipOut;
    const settle = Math.sin(clamp((u - 0.72) / 0.28, 0, 1) * Math.PI) * 0.04;

    out.bodyY = (0.04 * antic - 0.03 * tipEnv + settle) * m;
    out.bodyRoll = (-0.06 * tipEnv) * m;
    out.bodyYaw = (0.12 * tipEnv) * m;

    out.hoodPitch = (-0.08 * antic + 0.30 * tipEnv - 0.05 * settle) * m;
    out.hoodRoll = (0.14 * tipEnv) * m;
    out.hoodYaw = (-0.08 * tipEnv) * m;

    const wave = Math.sin(u * Math.PI * 6) * 0.05 * tipEnv;
    out.handLeftX = (-0.06 * tipEnv) * m;
    out.handLeftY = (0.64 * tipEnv + wave) * m;
    out.handLeftZ = (0.36 * tipEnv) * m;
    out.handLeftRotZ = (0.85 * tipEnv + wave * 3.0) * m;

    out.scytheRotZ = (-0.08 * tipEnv) * m;
    out.cloakRippleBoost = 0.025 * tipEnv * m;

    const winkIn = smoothstep(0.24, 0.34, u);
    const winkOut = 1 - smoothstep(0.58, 0.70, u);
    const winkAmt = winkIn * winkOut;
    out.opennessLeft = 1.0;
    out.opennessRight = lerp(1.0, 0.06, winkAmt);
    if (tipEnv > 0.25 && winkAmt < 0.15) {
      out.eyeShapeOverride = 'happy';
    }
    return out;
  }

  if (name === 'think') {
    const envIn = smoothstep(0.0, 0.18, u);
    const envOut = 1 - smoothstep(0.82, 1.0, u);
    const env = envIn * envOut;
    const aha = Math.sin(clamp((u - 0.80) / 0.20, 0, 1) * Math.PI);

    out.bodyY = (0.11 * env + 0.04 * aha) * m;
    out.bodyRoll = (0.07 * env) * m;
    out.hoodPitch = (-0.12 * env + 0.12 * aha) * m;
    out.hoodRoll = (0.13 * env) * m;
    out.hoodYaw = (Math.sin(u * Math.PI * 2.5) * 0.16 * env) * m;

    out.handLeftX = (-0.28 * env) * m;
    out.handLeftY = (0.42 * env) * m;
    out.handLeftZ = (0.28 * env) * m;
    out.handLeftRotZ = (0.65 * env) * m;

    out.scytheY = (0.06 * env) * m;
    out.scytheRotZ = (0.12 * env) * m;
    out.cloakRippleBoost = 0.03 * env * m;

    if (env > 0.15) {
      out.eyeShapeOverride = 'loading';
    }
    out.holoAlpha = smoothstep(0.08, 0.22, u) * (1 - smoothstep(0.80, 0.94, u));
    out.holoOrbitAngle = u * Math.PI * 2.6 * (reducedMotion ? 0.35 : 1.0);
    return out;
  }

  if (name === 'laugh') {
    const antic = Math.sin(clamp(u / 0.14, 0, 1) * Math.PI);
    const env = smoothstep(0.08, 0.20, u) * (1 - smoothstep(0.80, 0.98, u));
    const bounceWave = Math.abs(Math.sin(u * Math.PI * 5.2));
    const chuckleOsc = Math.sin(u * Math.PI * 10.4);

    out.bodyY = (-0.07 * antic + bounceWave * 0.22 * env) * m;
    out.bodyRoll = (chuckleOsc * 0.085 * env) * m;
    out.bodyScaleX = 1 + (0.07 * antic + (0.5 - bounceWave) * 0.09 * env) * m;
    out.bodyScaleY = 1 - (0.08 * antic - (bounceWave - 0.35) * 0.10 * env) * m;

    out.hoodPitch = (0.06 * antic - (0.16 + bounceWave * 0.14) * env) * m;
    out.hoodRoll = (chuckleOsc * 0.12 * env) * m;
    out.hoodY = (bounceWave * 0.045 * env) * m;

    out.cloakRoll = (chuckleOsc * 0.14 * env) * m;
    out.cloakYaw = (Math.cos(u * Math.PI * 10.4) * 0.18 * env) * m;
    out.cloakRippleBoost = 0.095 * env * m;

    out.handLeftY = (0.18 * env + bounceWave * 0.12 * env) * m;
    out.handLeftRotZ = (0.45 * env + chuckleOsc * 0.3 * env) * m;
    out.handRightY = (bounceWave * 0.08 * env) * m;
    out.scytheY = (bounceWave * 0.09 * env) * m;
    out.scytheRotZ = (-0.12 * env + chuckleOsc * 0.10 * env) * m;

    if (u > 0.06 && u < 0.94) {
      out.eyeShapeOverride = 'happy';
    }
    return out;
  }

  if (name === 'error') {
    const glitchEnv =
      smoothstep(0.02, 0.08, u) * (1 - smoothstep(0.42, 0.48, u));
    const rebootEnv =
      smoothstep(0.44, 0.50, u) * (1 - smoothstep(0.79, 0.85, u));
    const popEnv = Math.sin(clamp((u - 0.80) / 0.18, 0, 1) * Math.PI);

    const j1 = Math.sin(u * 145.3) * Math.cos(u * 87.1);
    const j2 = Math.cos(u * 193.7) * Math.sin(u * 61.9);
    const j3 = Math.sin(u * 121.5 + 1.4);

    out.bodyX = (j1 * 0.11 * glitchEnv) * m;
    out.bodyY = (j2 * 0.06 * glitchEnv - 0.10 * rebootEnv + 0.09 * popEnv) * m;
    out.bodyRoll = (j3 * 0.14 * glitchEnv - 0.05 * rebootEnv) * m;
    out.bodyPitch = (0.10 * rebootEnv - 0.05 * popEnv) * m;

    out.hoodPitch = (j2 * 0.14 * glitchEnv + 0.24 * rebootEnv - 0.08 * popEnv) * m;
    out.hoodRoll = (j1 * 0.22 * glitchEnv - 0.10 * rebootEnv) * m;
    out.hoodYaw = (j3 * 0.18 * glitchEnv) * m;

    out.cloakRoll = (j2 * 0.16 * glitchEnv) * m;
    out.cloakRippleBoost = (0.08 * glitchEnv) * m;

    out.scytheRotZ = (j1 * 0.22 * glitchEnv - 0.14 * rebootEnv + 0.06 * popEnv) * m;
    out.scytheRotX = (j3 * 0.12 * glitchEnv) * m;
    out.handLeftY = (j2 * 0.09 * glitchEnv - 0.08 * rebootEnv) * m;

    if (u < 0.46) {
      out.eyeShapeOverride = 'x';
      out.glitchIntensity = clamp(glitchEnv * (reducedMotion ? 0.55 : 1.0), 0, 1);
    } else if (u < 0.82) {
      out.rebootProgress = clamp((u - 0.46) / 0.36, 0, 1);
      out.glitchIntensity = u < 0.52 ? 0.35 : 0;
    } else {
      out.eyeShapeOverride = 'normal';
      out.opennessLeft = lerp(0.15, 1.0, smoothstep(0.82, 0.90, u));
      out.opennessRight = out.opennessLeft;
    }
    return out;
  }

  if (name === 'sleep') {
    const droopIn = smoothstep(0.04, 0.30, u);
    const wakeCut = 1 - smoothstep(0.68, 0.74, u);
    const sleepEnv = droopIn * wakeCut;

    const slipProg = smoothstep(0.18, 0.68, u) * wakeCut;
    const snoreBob = Math.sin((u - 0.25) * Math.PI * 5.0) * 0.03 * sleepEnv;

    const joltWave = Math.sin(clamp((u - 0.69) / 0.17, 0, 1) * Math.PI);
    const catchOvershoot = Math.sin(clamp((u - 0.82) / 0.18, 0, 1) * Math.PI);

    out.bodyY = (-0.22 * sleepEnv + snoreBob + 0.26 * joltWave - 0.04 * catchOvershoot) * m;
    out.bodyPitch = (0.16 * sleepEnv - 0.12 * joltWave) * m;
    out.bodyRoll = (-0.08 * sleepEnv + 0.09 * joltWave) * m;
    out.bodyScaleX = 1 + (0.05 * sleepEnv - 0.08 * joltWave) * m;
    out.bodyScaleY = 1 - (0.06 * sleepEnv - 0.10 * joltWave) * m;

    out.hoodPitch = (0.36 * sleepEnv + snoreBob * 1.4 - 0.22 * joltWave + 0.05 * catchOvershoot) * m;
    out.hoodRoll = (-0.14 * sleepEnv + 0.12 * joltWave) * m;
    out.hoodY = (-0.05 * sleepEnv + 0.06 * joltWave) * m;

    out.scytheX = (-0.12 * slipProg + 0.06 * joltWave) * m;
    out.scytheY = (-0.34 * slipProg + 0.16 * joltWave - 0.03 * catchOvershoot) * m;
    out.scytheRotZ = (0.48 * slipProg - 0.22 * joltWave + 0.06 * catchOvershoot) * m;
    out.scytheRotX = (0.14 * slipProg - 0.08 * joltWave) * m;

    out.handRightY = (-0.12 * slipProg + 0.14 * joltWave) * m;
    out.handRightRotZ = (0.25 * slipProg - 0.18 * joltWave) * m;
    out.handLeftY = (-0.08 * sleepEnv + 0.26 * joltWave) * m;
    out.handLeftRotZ = (-0.2 * sleepEnv + 0.55 * joltWave) * m;

    out.cloakRippleBoost = (0.07 * joltWave) * m;

    if (u < 0.70) {
      const closeAmt = smoothstep(0.08, 0.28, u);
      out.opennessLeft = lerp(1.0, 0.07, closeAmt);
      out.opennessRight = lerp(1.0, 0.07, closeAmt);
    } else {
      const popOpen = smoothstep(0.70, 0.74, u);
      out.opennessLeft = lerp(0.07, 1.0, popOpen);
      out.opennessRight = lerp(0.07, 1.0, popOpen);
    }
    return out;
  }

  // ============================================================
  // STAGE 4: ADVANCED EMOTES
  // ============================================================

  if (name === 'scytheSpin') {
    // 1. Scythe Spin:
    // 0.00..0.18: Winds up — twists torso & draws scythe back with intense focused eyes
    // 0.18..0.78: Releases scythe into a blazing 2.5-turn circular orbit around his body with a green energy trail!
    // 0.78..1.00: Snatches/catches the scythe cleanly with recoil overshoot & proud bounce back to idle!
    const windup = Math.sin(clamp(u / 0.20, 0, 1) * Math.PI);
    const orbitIn = smoothstep(0.16, 0.24, u);
    const orbitOut = 1 - smoothstep(0.76, 0.84, u);
    const orbitMix = orbitIn * orbitOut;
    const catchPop = Math.sin(clamp((u - 0.77) / 0.20, 0, 1) * Math.PI);

    const spinT = clamp((u - 0.16) / 0.66, 0, 1);
    const easedSpin = spinT < 0.5
      ? 2 * spinT * spinT
      : 1 - Math.pow(-2 * spinT + 2, 2) / 2;
    const totalTurns = reducedMotion ? 1.0 : 2.5;
    const orbitAngle = easedSpin * Math.PI * 2 * totalTurns;

    // Anticipation windup -> proud floating hover during orbit -> snappy catch recoil
    out.bodyY = (-0.08 * windup + 0.14 * orbitMix - 0.07 * catchPop) * m;
    out.bodyYaw = (-0.38 * windup + Math.sin(orbitAngle) * 0.28 * orbitMix + 0.16 * catchPop) * m;
    out.bodyRoll = (0.14 * windup - 0.08 * catchPop) * m;
    out.bodyScaleX = 1 + (0.06 * catchPop) * m;
    out.bodyScaleY = 1 - (0.06 * catchPop) * m;

    out.hoodYaw = (0.18 * windup + Math.cos(orbitAngle) * 0.20 * orbitMix) * m;
    out.hoodPitch = (-0.10 * orbitMix + 0.08 * catchPop) * m;

    // Hands conduct the spinning scythe orbit, then right hand snaps out to catch!
    out.handRightX = (-0.18 * windup + 0.12 * catchPop) * m;
    out.handRightY = (0.20 * windup + 0.14 * orbitMix + 0.18 * catchPop) * m;
    out.handRightRotZ = (-0.45 * windup + 0.35 * catchPop) * m;
    out.handLeftY = (0.28 * orbitMix + 0.12 * catchPop) * m;
    out.handLeftRotZ = (0.55 * orbitMix) * m;

    // Local scythe windup & catch kick (blended seamlessly with orbit mode)
    out.scytheRotZ = (-0.65 * windup + 0.32 * catchPop) * m;
    out.scytheY = (0.12 * windup + 0.16 * catchPop) * m;

    out.scytheOrbitMix = orbitMix;
    out.scytheOrbitAngle = orbitAngle;
    out.scytheOrbitRadius = 1.24;
    out.scytheTrailAlpha = smoothstep(0.18, 0.28, u) * (1 - smoothstep(0.72, 0.82, u));

    out.cloakRippleBoost = (0.10 * orbitMix + 0.05 * catchPop) * m;
    out.cloakYaw = (Math.sin(orbitAngle) * 0.22 * orbitMix) * m;

    if (u > 0.08 && u < 0.78) {
      out.eyeShapeOverride = 'angry';
    } else if (u >= 0.78 && u < 0.96) {
      out.eyeShapeOverride = 'happy';
    }
    return out;
  }

  if (name === 'glitchTeleport') {
    // 2. Glitch Teleport:
    // 0.00..0.14: Glitch anticipation shake at home (0, 0)
    // 0.14..0.52: Breaks into 56 binary cubes & streams across the screen to far right (+1.68, +0.34)
    // 0.52..0.68: Reassembles cleanly on the right with triumphant pose & happy eyes!
    // 0.68..0.92: Breaks into binary cubes & streams smoothly back to home (0, 0)
    // 0.92..1.00: Reassembles at home with crisp follow-through pop!
    const targetX = reducedMotion ? 0.95 : 1.68;
    const targetY = reducedMotion ? 0.15 : 0.34;

    if (u < 0.15) {
      const k = smoothstep(0.0, 0.15, u);
      const jit = Math.sin(u * 180) * 0.09 * k * m;
      out.bodyX = jit;
      out.bodyScaleX = 1 - 0.18 * k * m;
      out.bodyScaleY = 1 + 0.16 * k * m;
      out.glitchIntensity = k;
      out.cloakRippleBoost = 0.09 * k * m;
    } else if (u < 0.50) {
      // Streaming outbound as binary cubes!
      const sT = (u - 0.15) / 0.35;
      out.rigVisible = false;
      out.rootX = lerp(0, targetX, smoothstep(0, 1, sT));
      out.rootY = lerp(0, targetY, smoothstep(0, 1, sT));
      out.vfxCubes = {
        active: true,
        streamT: sT,
        fromX: 0,
        fromY: 0.22,
        toX: targetX,
        toY: targetY + 0.22,
        scatterAmp: 1.0,
      };
    } else if (u < 0.68) {
      // Reassembled on the right! Pop-in bounce + cheeky look back left!
      const localU = (u - 0.50) / 0.18;
      const pop = Math.sin(clamp(localU / 0.45, 0, 1) * Math.PI);
      const exitShake = smoothstep(0.75, 1.0, localU);
      out.rootX = targetX;
      out.rootY = targetY;
      out.bodyScaleX = 1 + (0.14 * pop - 0.15 * exitShake) * m;
      out.bodyScaleY = 1 - (0.10 * pop - 0.14 * exitShake) * m;
      out.hoodYaw = -0.25 * m;
      out.gazeOverrideX = -0.75;
      out.eyeShapeOverride = localU < 0.72 ? 'happy' : 'normal';
      out.glitchIntensity = localU < 0.22 ? 1 - localU / 0.22 : exitShake;
      out.cloakRippleBoost = 0.07 * m;
    } else if (u < 0.92) {
      // Streaming back home to (0, 0) as binary cubes!
      const sT = (u - 0.68) / 0.24;
      out.rigVisible = false;
      out.rootX = lerp(targetX, 0, smoothstep(0, 1, sT));
      out.rootY = lerp(targetY, 0, smoothstep(0, 1, sT));
      out.vfxCubes = {
        active: true,
        streamT: sT,
        fromX: targetX,
        fromY: targetY + 0.22,
        toX: 0,
        toY: 0.22,
        scatterAmp: 0.95,
      };
    } else {
      // Crisp follow-through reassembly pop at home (0, 0)!
      const localU = (u - 0.92) / 0.08;
      const pop = Math.sin(localU * Math.PI);
      out.bodyY = 0.10 * pop * m;
      out.bodyScaleX = 1 + 0.11 * pop * m;
      out.bodyScaleY = 1 - 0.09 * pop * m;
      out.glitchIntensity = (1 - localU) * 0.65;
      out.cloakRippleBoost = 0.06 * pop * m;
    }
    return out;
  }

  if (name === 'portalSlash') {
    // 3. Portal Slash:
    // 0.00..0.16: Wind up scythe overhead with angry eyes
    // 0.16..0.28: Slashes a glowing emerald rift open at (+1.28, +0.22)
    // 0.28..0.46: Flies cleanly into Portal 1 and vanishes into hyperspace
    // 0.46..0.55: Second glowing portal opens at (-0.28, +0.25, +1.0)
    // 0.55..0.76: BURSTS OUT of Portal 2 right toward the viewer (rootScale surges to 1.82!)
    // 0.76..1.00: Swoops smoothly back home to (0, 0, 0) scale 1.0 as both portals seal!
    const p1X = 1.28;
    const p1Y = 0.22;
    const p2X = -0.22;
    const p2Y = 0.22;

    const p1Alpha = smoothstep(0.18, 0.26, u) * (1 - smoothstep(0.48, 0.58, u));
    const p2Alpha = smoothstep(0.46, 0.55, u) * (1 - smoothstep(0.76, 0.88, u));
    const slashAlpha =
      Math.sin(clamp((u - 0.14) / 0.14, 0, 1) * Math.PI);

    out.vfxPortal = {
      p1Alpha,
      p1X,
      p1Y,
      p1Z: 0.25,
      p2Alpha,
      p2X,
      p2Y,
      p2Z: 1.05,
      slashAlpha,
      slashX: p1X - 0.12,
      slashY: p1Y + 0.05,
      slashRotZ: -0.35,
    };

    if (u < 0.28) {
      // Windup (0..0.15) -> forceful diagonal slash (0.15..0.28)
      const wind = smoothstep(0.0, 0.14, u) * (1 - smoothstep(0.14, 0.22, u));
      const swing = smoothstep(0.14, 0.24, u);
      out.bodyYaw = (-0.35 * wind + 0.48 * swing) * m;
      out.bodyRoll = (0.14 * wind - 0.16 * swing) * m;
      out.scytheRotZ = (-1.15 * wind + 0.95 * swing) * m;
      out.scytheX = (0.35 * swing) * m;
      out.scytheY = (0.28 * wind - 0.10 * swing) * m;
      out.eyeShapeOverride = 'angry';
    } else if (u < 0.46) {
      // Dive & fly smoothly into Portal 1!
      const diveT = (u - 0.28) / 0.18;
      const ease = diveT * diveT;
      out.rootX = lerp(0, p1X, ease);
      out.rootY = lerp(0, p1Y, ease) + Math.sin(diveT * Math.PI) * 0.22;
      out.rootScale = lerp(1.0, 0.12, smoothstep(0.45, 1.0, diveT));
      out.rootRotZ = -0.38 * ease * m;
      out.rootRotY = 0.55 * ease * m;
      out.cloakStreamX = -0.45 * ease * m;
      out.cloakRippleBoost = 0.09 * m;
      out.eyeShapeOverride = 'angry';
      if (diveT > 0.94) out.rigVisible = false;
    } else if (u < 0.55) {
      // Inside hyperspace between Portal 1 and Portal 2
      out.rigVisible = false;
      out.rootX = p2X;
      out.rootY = p2Y;
      out.rootScale = 0.15;
    } else if (u < 0.77) {
      // BURSTS OUT of Portal 2 right toward the viewer!!
      const burstT = (u - 0.55) / 0.22;
      const surge = 1 - Math.pow(1 - clamp(burstT / 0.58, 0, 1), 3);
      const holdBack = smoothstep(0.75, 1.0, burstT);
      const peakScale = reducedMotion ? 1.32 : 1.78;
      out.rootX = lerp(p2X, -0.05, surge);
      out.rootY = lerp(p2Y, -0.04, surge) + Math.sin(burstT * Math.PI) * 0.14;
      out.rootZ = lerp(0.8, 1.4, surge);
      out.rootScale = lerp(0.18, peakScale, surge) - holdBack * 0.18;
      out.bodyPitch = (0.14 * surge) * m;
      out.scytheRotZ = (-0.52 * surge) * m;
      out.handLeftY = (0.28 * surge) * m;
      out.cloakStreamZ = -0.55 * surge * m;
      out.cloakRippleBoost = 0.12 * surge * m;
      out.eyeShapeOverride = 'angry';
    } else {
      // Graceful return swoop home to (0, 0, 0) & scale 1.0!
      const retT = (u - 0.77) / 0.23;
      const ease = 1 - Math.pow(1 - retT, 3);
      const peakScale = reducedMotion ? 1.32 : 1.78;
      out.rootX = lerp(-0.05, 0, ease);
      out.rootY = lerp(-0.04, 0, ease) + Math.sin(retT * Math.PI) * 0.12;
      out.rootZ = lerp(1.4, 0, ease);
      out.rootScale = lerp(peakScale - 0.18, 1.0, ease);
      out.cloakStreamZ = -0.25 * (1 - ease) * m;
      out.cloakRippleBoost = 0.06 * (1 - ease) * m;
      out.eyeShapeOverride = retT < 0.65 ? 'happy' : null;
    }
    return out;
  }

  if (name === 'bugHunt') {
    // 4. Bug Hunt:
    // 0.00..0.18: Tiny digital cyber-bug crawls in from right (+2.2 -> +0.92, y = -0.84)
    // 0.18..0.28: Reaper Bot notices it (looks down-right, startled hop, angry eyes!)
    // 0.28..0.48: Chases bug to right & swings scythe — MISSES ONCE! Bug darts across to left (-1.28, -0.54)!
    // 0.48..0.72: Double-take -> rockets left -> diagonal scythe slash -> SLICES IT!
    // 0.72..1.00: Returns home & celebrates with happy bounces + emerald sparkles!
    const bugActive = u < 0.84;
    const sliced = u >= 0.66;
    const sliceProgress = sliced ? clamp((u - 0.66) / 0.18, 0, 1) : 0;

    let bugX = 2.2;
    let bugY = -0.84;
    let bugRotZ = 0;

    if (u < 0.36) {
      // Crawls from far right to (+0.92, -0.84)
      const crawlT = clamp(u / 0.22, 0, 1);
      bugX = lerp(2.25, 0.92, smoothstep(0, 1, crawlT));
      bugY = -0.84 + Math.sin(u * 38) * 0.025;
      bugRotZ = Math.PI; // facing left
    } else if (u < 0.50) {
      // Dodges first miss! Zips swiftly across the floor to (-1.26, -0.54)!
      const dodgeT = clamp((u - 0.36) / 0.14, 0, 1);
      bugX = lerp(0.92, -1.26, smoothstep(0, 1, dodgeT));
      bugY = lerp(-0.84, -0.54, dodgeT) + Math.sin(dodgeT * Math.PI) * 0.24;
      bugRotZ = Math.PI;
    } else {
      // Scurries nervously around (-1.26, -0.54) until sliced at u = 0.66
      const jitter = sliced ? 0 : Math.sin(u * 45) * 0.04;
      bugX = -1.26 + jitter;
      bugY = -0.54 + Math.abs(Math.cos(u * 45)) * 0.02;
      bugRotZ = 0;
    }

    // Two distinct scythe slashes: Miss #1 at u ~ 0.38, Slice hit #2 at u ~ 0.66!
    const missSlash = Math.sin(clamp((u - 0.35) / 0.09, 0, 1) * Math.PI);
    const hitSlash = Math.sin(clamp((u - 0.63) / 0.10, 0, 1) * Math.PI);
    const activeSlashAlpha = Math.max(missSlash, hitSlash);
    const isHitSlash = hitSlash >= missSlash;

    out.vfxBug = {
      active: bugActive,
      x: bugX,
      y: bugY,
      z: 0.52,
      rotZ: bugRotZ,
      crawlPhase: u * 44,
      sliced,
      sliceProgress,
      slashAlpha: activeSlashAlpha,
      slashX: isHitSlash ? -1.24 : 0.90,
      slashY: isHitSlash ? -0.52 : -0.78,
      slashRotZ: isHitSlash ? 0.55 : -0.65,
      celebAlpha: smoothstep(0.75, 0.82, u) * (1 - smoothstep(0.92, 1.0, u)),
    };

    if (u < 0.16) {
      // Unaware idle -> begins looking right toward crawling bug
      const notice = smoothstep(0.10, 0.16, u);
      out.gazeOverrideX = lerp(0, 0.85, notice);
      out.gazeOverrideY = lerp(0, -0.75, notice);
      out.hoodYaw = 0.24 * notice * m;
      out.hoodPitch = 0.14 * notice * m;
    } else if (u < 0.28) {
      // Notices bug! Startled little hop & locks on!
      const hop = Math.sin(((u - 0.16) / 0.12) * Math.PI);
      out.bodyY = 0.18 * hop * m;
      out.gazeOverrideX = 0.9;
      out.gazeOverrideY = -0.8;
      out.hoodYaw = 0.32 * m;
      out.hoodPitch = 0.20 * m;
      out.eyeShapeOverride = 'angry';
    } else if (u < 0.48) {
      // Chases right & swings scythe — MISSES!
      const chaseT = clamp((u - 0.28) / 0.10, 0, 1);
      const swing = Math.sin(clamp((u - 0.35) / 0.11, 0, 1) * Math.PI);
      out.rootX = lerp(0, 0.42, smoothstep(0, 1, chaseT));
      out.rootY = lerp(0, -0.34, smoothstep(0, 1, chaseT));
      out.rootRotZ = -0.18 * chaseT * m;
      out.hoodYaw = 0.22 * m;
      out.gazeOverrideX = u > 0.40 ? -0.85 : 0.7;
      out.gazeOverrideY = -0.75;
      out.scytheRotZ = (-0.95 * swing) * m;
      out.scytheX = (0.42 * swing) * m;
      out.cloakStreamX = -0.35 * chaseT * m;
      out.cloakRippleBoost = 0.08 * m;
      out.eyeShapeOverride = 'angry';
    } else if (u < 0.73) {
      // Rockets left across screen & SLICES the bug!
      const dashT = clamp((u - 0.48) / 0.14, 0, 1);
      const easeDash = smoothstep(0, 1, dashT);
      const sliceSwing = Math.sin(clamp((u - 0.62) / 0.10, 0, 1) * Math.PI);
      out.rootX = lerp(0.42, -0.72, easeDash);
      out.rootY = lerp(-0.34, -0.14, easeDash) + Math.sin(dashT * Math.PI) * 0.22;
      out.rootRotZ = (0.28 * (1 - dashT * 0.4)) * m;
      out.hoodYaw = -0.25 * m;
      out.gazeOverrideX = -0.85;
      out.gazeOverrideY = -0.65;
      out.scytheRotZ = (0.95 * sliceSwing) * m;
      out.scytheX = (-0.36 * sliceSwing) * m;
      out.cloakStreamX = 0.55 * (1 - dashT * 0.5) * m;
      out.cloakRippleBoost = 0.10 * m;
      out.eyeShapeOverride = 'angry';
    } else {
      // Returns smoothly to center & celebrates with happy bounces!
      const retT = clamp((u - 0.73) / 0.12, 0, 1);
      const celebT = clamp((u - 0.78) / 0.22, 0, 1);
      const celebEnv = smoothstep(0.0, 0.18, celebT) * (1 - smoothstep(0.72, 1.0, celebT));
      const bounce = Math.abs(Math.sin(celebT * Math.PI * 3.0));
      out.rootX = lerp(-0.72, 0, smoothstep(0, 1, retT));
      out.rootY = lerp(-0.14, 0, smoothstep(0, 1, retT));
      out.bodyY = bounce * 0.24 * celebEnv * m;
      out.bodyScaleX = 1 + (0.4 - bounce) * 0.08 * celebEnv * m;
      out.bodyScaleY = 1 - (0.4 - bounce) * 0.09 * celebEnv * m;
      out.scytheY = 0.26 * celebEnv * m;
      out.scytheRotZ = (-0.28 * celebEnv + Math.sin(celebT * Math.PI * 6) * 0.10 * celebEnv) * m;
      out.handLeftY = (0.48 * celebEnv + bounce * 0.12 * celebEnv) * m;
      out.handLeftRotZ = 0.75 * celebEnv * m;
      out.cloakRippleBoost = 0.08 * celebEnv * m;
      out.eyeShapeOverride = celebT < 0.92 ? 'happy' : null;
    }
    return out;
  }

  // ============================================================
  // 5. Soul Fly: swoops in a big loop, cloak streaming behind, settles exactly in place!
  // ============================================================
  // 0.00..0.14: Anticipation crouch/dip down
  // 0.14..0.86: Sweeping figure-8 / wide grand loop across screen, banking into turns, cloak streaming behind!
  // 0.86..1.00: Graceful upright brake & follow-through settle at exact (0, 0, 0)!
  if (u < 0.14) {
    const dip = Math.sin((u / 0.14) * Math.PI);
    out.bodyY = -0.18 * dip * m;
    out.bodyScaleX = 1 + 0.09 * dip * m;
    out.bodyScaleY = 1 - 0.10 * dip * m;
    out.hoodPitch = 0.16 * dip * m;
    out.cloakRippleBoost = 0.05 * dip * m;
    return out;
  }

  if (u <= 0.88) {
    const fT = (u - 0.14) / 0.74; // 0..1 across full flight loop
    // Smooth S-curve speed envelope so takeoff & landing velocities ease smoothly to 0
    const s = fT * fT * (3 - 2 * fT);
    const theta = s * Math.PI * 2;

    const loopRx = reducedMotion ? 1.0 : 1.92;
    const loopRy = reducedMotion ? 0.52 : 0.96;

    // Grand soaring ribbon loop: rises up-right -> arches high across top -> swoops sweeping low-left -> climbs home!
    const x = Math.sin(theta) * loopRx;
    const y = Math.sin(theta * 2) * loopRy * 0.56 + (1 - Math.cos(theta)) * 0.34;
    const z = Math.sin(theta) * 0.35;

    // Analytical velocity tangent for authentic banking & cloak trailing!
    const ds = 6 * fT * (1 - fT);
    const dTheta = ds * Math.PI * 2;
    const vx = Math.cos(theta) * loopRx * dTheta;
    const vy = (Math.cos(theta * 2) * 2 * loopRy * 0.56 + Math.sin(theta) * 0.34) * dTheta;
    const speed = Math.hypot(vx, vy);
    const invSp = speed > 0.001 ? 1 / speed : 0;
    const nx = vx * invSp;
    const ny = vy * invSp;
    const flightEnv = Math.sin(fT * Math.PI);

    out.rootX = x;
    out.rootY = y;
    out.rootZ = z;
    // Fake dramatic 3D orthographic depth subtly during the swoop
    out.rootScale = 1 + Math.sin(theta) * 0.14 * m;

    // Bank into turns & pitch gently along velocity!
    out.rootRotZ = clamp(-vx * 0.045, -0.45, 0.45) * flightEnv * m;
    out.rootRotY = clamp(vx * 0.055, -0.52, 0.52) * flightEnv * m;
    out.bodyPitch = clamp(-vy * 0.035 + 0.14 * flightEnv, -0.25, 0.32) * m;

    // Cloak streams dramatically BEHIND flight direction!!
    const streamMag = clamp(speed * 0.055, 0, 0.72) * flightEnv * m;
    out.cloakStreamX = -nx * streamMag;
    out.cloakStreamY = -ny * streamMag * 0.65;
    out.cloakStreamZ = -0.32 * flightEnv * m;
    out.cloakRippleBoost = (0.12 * flightEnv) * m;

    // Scythe trails sleekly behind his soaring body
    out.scytheRotZ = (0.38 * flightEnv - vx * 0.025) * m;
    out.scytheRotX = (0.22 * flightEnv) * m;

    out.vfxSoulTrail = {
      active: true,
      alpha: flightEnv * 0.92,
      headX: x,
      headY: y,
      headZ: z - 0.15,
    };

    if (flightEnv > 0.25) {
      out.eyeShapeOverride = 'happy';
    }
    return out;
  }

  // 0.88..1.00: Crisp upright hover brake & follow-through settle at exact (0, 0, 0)
  const settleT = (u - 0.88) / 0.12;
  const settleWave = Math.sin(settleT * Math.PI);
  out.bodyY = -0.06 * settleWave * m;
  out.bodyScaleX = 1 + 0.05 * settleWave * m;
  out.bodyScaleY = 1 - 0.05 * settleWave * m;
  out.cloakRippleBoost = 0.05 * (1 - settleT) * m;
  out.vfxSoulTrail = {
    active: true,
    alpha: (1 - settleT) * 0.45,
    headX: 0,
    headY: 0,
    headZ: -0.15,
  };
  return out;
}

/** Backwards-compatible alias for Stage 3 tests */
export function evalBasicEmote(
  name: BasicEmoteName,
  uRaw: number,
  reducedMotion = false,
): EmotePoseOverride {
  return evalEmote(name, uRaw, reducedMotion);
}

/**
 * Advances the active emote timer and returns the current pose override.
 * Automatically returns to idle (`active: null`) once the emote finishes.
 */
export function stepEmoteState(
  state: EmoteControllerState,
  dt: number,
  reducedMotion = false,
): EmotePoseOverride {
  if (!state.active || state.duration <= 0) {
    return createNeutralEmoteOverride();
  }
  const safeDt = clamp(dt, 0, 0.1);
  state.elapsed += safeDt;
  if (state.elapsed >= state.duration) {
    stopEmote(state);
    return createNeutralEmoteOverride();
  }
  const u = state.elapsed / state.duration;
  return evalEmote(state.active, u, reducedMotion);
}
