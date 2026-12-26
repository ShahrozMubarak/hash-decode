import { clamp, lerp } from './math';

export type EyeShape = 'normal' | 'happy' | 'angry' | 'x' | 'heart' | 'loading';

export const EYE_SHAPES: ReadonlyArray<{ key: EyeShape; label: string }> = [
  { key: 'normal', label: 'Normal' },
  { key: 'happy', label: 'Happy' },
  { key: 'angry', label: 'Angry' },
  { key: 'x', label: 'X' },
  { key: 'heart', label: 'Heart' },
  { key: 'loading', label: 'Loading' },
];

export interface BlinkState {
  timer: number;
  nextBlinkAt: number;
  isBlinking: boolean;
  blinkElapsed: number;
  duration: number;
  openness: number;
  cycleCount: number;
}

export function createBlinkState(): BlinkState {
  return {
    timer: 0,
    nextBlinkAt: 2.8,
    isBlinking: false,
    blinkElapsed: 0,
    duration: 0.19,
    openness: 1,
    cycleCount: 0,
  };
}

export function triggerBlink(state: BlinkState): void {
  state.isBlinking = true;
  state.blinkElapsed = 0;
  state.duration = 0.18;
}

/**
 * Advances automatic & manual eye blinking.
 * Returns normalized eye openness in [0.05, 1.0].
 */
export function stepBlinkState(
  state: BlinkState,
  dt: number,
  reducedMotion = false,
): number {
  const safeDt = clamp(dt, 0, 0.1);
  if (reducedMotion) {
    state.isBlinking = false;
    state.openness = 1;
    return 1;
  }

  if (state.isBlinking) {
    state.blinkElapsed += safeDt;
    const u = state.blinkElapsed / state.duration;
    if (u >= 1) {
      state.isBlinking = false;
      state.blinkElapsed = 0;
      state.openness = 1;
      state.timer = 0;
      state.cycleCount += 1;
      // Deterministic organic cadence between 2.4s and 4.6s (occasionally a double blink)
      const pseudo = Math.abs(Math.sin(state.cycleCount * 12.9898) * 43758.5453) % 1;
      state.nextBlinkAt = pseudo < 0.18 ? 0.32 : 2.4 + pseudo * 2.2;
    } else {
      // Fast snap shut (0..0.42), brief hold (0.42..0.55), crisp pop open (0.55..1.0)
      if (u < 0.42) {
        const k = u / 0.42;
        state.openness = lerp(1, 0.05, k * k);
      } else if (u < 0.55) {
        state.openness = 0.05;
      } else {
        const k = (u - 0.55) / 0.45;
        const ease = 1 - Math.pow(1 - k, 2.5);
        state.openness = lerp(0.05, 1, ease);
      }
    }
    return state.openness;
  }

  state.timer += safeDt;
  if (state.timer >= state.nextBlinkAt) {
    triggerBlink(state);
  }
  state.openness = 1;
  return 1;
}

export interface GazeState {
  targetX: number;
  targetY: number;
  currentX: number;
  currentY: number;
}

export function createGazeState(): GazeState {
  return {
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
  };
}

export function setGazeTarget(state: GazeState, nx: number, ny: number): void {
  state.targetX = clamp(nx, -1, 1);
  state.targetY = clamp(ny, -1, 1);
}

/**
 * Smoothly damps eye gaze toward cursor target with frame-rate-independent decay.
 */
export function stepGazeState(
  state: GazeState,
  dt: number,
  reducedMotion = false,
): { x: number; y: number } {
  if (reducedMotion) {
    state.currentX = state.targetX * 0.45;
    state.currentY = state.targetY * 0.45;
    return { x: state.currentX, y: state.currentY };
  }
  const safeDt = clamp(dt, 0, 0.1);
  const alpha = 1 - Math.exp(-9.5 * safeDt);
  state.currentX = lerp(state.currentX, state.targetX, alpha);
  state.currentY = lerp(state.currentY, state.targetY, alpha);
  return { x: state.currentX, y: state.currentY };
}

export interface IdlePose {
  bodyY: number;
  bodyRoll: number;
  bodyPitch: number;
  hoodPitch: number;
  hoodYaw: number;
  scytheSwayZ: number;
  scytheSwayX: number;
  scytheBobY: number;
  handRightY: number;
  handLeftY: number;
  handLeftZ: number;
  shadowScale: number;
  shadowOpacity: number;
}

/**
 * Evaluates Stage 2 floating idle animation pose:
 * - Buoyant vertical hover + subtle weightless tilt
 * - Scythe swaying with a realistic phase delay (~0.65 rad) behind the body bob
 * - Subtle secondary follow-through on gloved hands & breathing ground shadow
 */
export function evalIdlePose(
  timeSec: number,
  gazeX = 0,
  gazeY = 0,
  reducedMotion = false,
): IdlePose {
  if (reducedMotion) {
    return {
      bodyY: 0,
      bodyRoll: 0,
      bodyPitch: 0,
      hoodPitch: -gazeY * 0.04,
      hoodYaw: gazeX * 0.07,
      scytheSwayZ: 0,
      scytheSwayX: 0,
      scytheBobY: 0,
      handRightY: 0,
      handLeftY: 0,
      handLeftZ: 0,
      shadowScale: 1,
      shadowOpacity: 0.42,
    };
  }

  // Primary buoyant floating rhythm (~0.32 Hz = ~3.1s period)
  const w = 2.02;
  const bob = Math.sin(timeSec * w);
  const drift = Math.sin(timeSec * 1.13 + 0.7);

  // Scythe trails behind the floating body by ~0.68 radians (~0.34s delay) for lush weight!
  const lagPhase = timeSec * w - 0.68;
  const scytheLag = Math.sin(lagPhase);
  const scytheSub = Math.sin(timeSec * 1.13 - 0.55);

  // Left hand lags slightly behind body bob as well
  const leftHandLag = Math.sin(timeSec * w - 0.45);

  const bodyY = bob * 0.095 + drift * 0.018;
  const bodyRoll = drift * 0.032;
  const bodyPitch = Math.cos(timeSec * w) * 0.022;

  // Subtle head curiosity tilt following cursor gaze
  const hoodYaw = clamp(gazeX, -1, 1) * 0.16 + Math.sin(timeSec * 0.72) * 0.03;
  const hoodPitch = -clamp(gazeY, -1, 1) * 0.10 + Math.sin(timeSec * w - 0.25) * 0.025;

  // Shadow contracts & softens slightly when Reaper Bot floats higher
  const shadowScale = 1 - bob * 0.075;
  const shadowOpacity = 0.42 - bob * 0.065;

  return {
    bodyY,
    bodyRoll,
    bodyPitch,
    hoodPitch,
    hoodYaw,
    scytheSwayZ: scytheLag * 0.068 + scytheSub * 0.024,
    scytheSwayX: Math.cos(lagPhase) * 0.028,
    scytheBobY: scytheLag * 0.034,
    handRightY: scytheLag * 0.024,
    handLeftY: leftHandLag * 0.028,
    handLeftZ: Math.cos(timeSec * w - 0.45) * 0.018,
    shadowScale,
    shadowOpacity,
  };
}

export interface DriftSymbolSeed {
  id: number;
  glyphIndex: number;
  baseRadius: number;
  baseAngle: number;
  baseY: number;
  riseSpeed: number;
  orbitSpeed: number;
  swayAmp: number;
  swayPhase: number;
  scale: number;
  zBias: number;
}

export interface DriftSymbolTransform {
  x: number;
  y: number;
  z: number;
  scale: number;
  opacity: number;
  rotZ: number;
}

/**
 * Generates deterministic seeds for floating neon-green code symbols around Reaper Bot,
 * keeping a clean exclusion zone directly in front of the face screen.
 */
export function createDriftSymbolSeeds(count = 22): DriftSymbolSeed[] {
  const seeds: DriftSymbolSeed[] = [];
  const rand = (n: number) => {
    const s = Math.sin(n * 91.3458 + 17.13) * 47453.5453;
    return s - Math.floor(s);
  };

  for (let i = 0; i < count; i++) {
    const r1 = rand(i * 7 + 1);
    const r2 = rand(i * 7 + 2);
    const r3 = rand(i * 7 + 3);
    const r4 = rand(i * 7 + 4);
    const r5 = rand(i * 7 + 5);

    // Distribute gracefully in a wide halo around the mascot (radius 1.15..2.35)
    const angle = (i / count) * Math.PI * 2 + (r1 - 0.5) * 0.35;
    const radius = 1.18 + r2 * 1.18;
    const baseY = -1.35 + r3 * 2.85;

    seeds.push({
      id: i,
      glyphIndex: i % 8,
      baseRadius: radius,
      baseAngle: angle,
      baseY,
      riseSpeed: 0.14 + r4 * 0.18,
      orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.08 + r5 * 0.10),
      swayAmp: 0.06 + r1 * 0.11,
      swayPhase: r2 * Math.PI * 2,
      scale: 0.13 + r4 * 0.14,
      zBias: r5 < 0.65 ? -0.35 : 0.25,
    });
  }
  return seeds;
}

/**
 * Evaluates a single drifting code symbol's 3D position, rotation, and smooth fade envelope.
 */
export function evalDriftSymbol(
  seed: DriftSymbolSeed,
  timeSec: number,
  reducedMotion = false,
): DriftSymbolTransform {
  const t = reducedMotion ? 0 : timeSec;
  const span = 3.1;
  const minY = -1.45;
  // Continuous upward drift with seamless wrap-around
  const rawY = ((seed.baseY - minY + t * seed.riseSpeed) % span + span) % span;
  const y = minY + rawY;
  const normY = rawY / span; // 0 at bottom -> 1 at top

  // Smooth fade-in at bottom & fade-out at top
  const fadeIn = clamp(normY / 0.16, 0, 1);
  const fadeOut = clamp((1 - normY) / 0.22, 0, 1);
  const pulse = 0.78 + 0.22 * Math.sin(t * 2.4 + seed.swayPhase);
  const opacity = fadeIn * fadeOut * pulse * 0.88;

  const angle = seed.baseAngle + t * seed.orbitSpeed;
  const sway = Math.sin(t * 1.4 + seed.swayPhase) * seed.swayAmp;
  const radius = seed.baseRadius + sway;

  let x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius * 0.65 + seed.zBias;

  // Keep a clear corridor directly in front of the glowing face screen so eyes never get obscured
  if (z > 0.35 && Math.abs(x) < 0.85 && y > -0.1 && y < 1.35) {
    x += x >= 0 ? 0.65 : -0.65;
  }

  return {
    x,
    y,
    z,
    scale: seed.scale * (0.85 + 0.15 * fadeIn),
    opacity,
    rotZ: Math.sin(t * 0.9 + seed.swayPhase) * 0.22,
  };
}
