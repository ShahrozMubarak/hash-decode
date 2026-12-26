import { clamp, lerp, smootherstep, smoothstep } from './math';

export interface FlightBounds {
  /** Half-width of the orthographic viewport in world units */
  halfW: number;
  /** Half-height of the orthographic viewport in world units */
  halfH: number;
  /** Resting anchor X in world units */
  restX: number;
  /** Resting anchor Y in world units */
  restY: number;
  /** Base resting scale (1 in studio, ~1 in corner widget where camera handles 140px size) */
  restScale: number;
}

export interface FlightSample {
  /** World-space position offset from restX/restY/0 */
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  /** Orthographic fake-depth scale multiplier (1.0 at start and end) */
  scale: number;
  /** Flight orientation offsets (radians) applied cleanly over base hover orientation */
  rotX: number;
  rotY: number;
  rotZ: number;
  /** Wingbeat speed multiplier (flaps faster when accelerating / flying fast) */
  flapSpeed: number;
  /** Wingbeat amplitude multiplier */
  flapAmp: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Pure Catmull-Rom spline evaluator over an array of 3D control points.
 * Clamps endpoints smoothly so t=0 is exact p[0] and t=1 is exact p[n-1].
 */
function evalCatmullRom3(points: Vec3[], t: number): Vec3 {
  const n = points.length;
  if (n === 0) return { x: 0, y: 0, z: 0 };
  if (n === 1) return { ...points[0] };

  const tc = clamp(t, 0, 1);
  const segCount = n - 1;
  const scaled = tc * segCount;
  const i = Math.min(Math.floor(scaled), segCount - 1);
  const u = scaled - i;

  const p0 = points[Math.max(0, i - 1)];
  const p1 = points[i];
  const p2 = points[Math.min(n - 1, i + 1)];
  const p3 = points[Math.min(n - 1, i + 2)];

  const u2 = u * u;
  const u3 = u2 * u;

  const catmull = (v0: number, v1: number, v2: number, v3: number) =>
    0.5 *
    (2 * v1 +
      (-v0 + v2) * u +
      (2 * v0 - 5 * v1 + 4 * v2 - v3) * u2 +
      (-v0 + 3 * v1 - 3 * v2 + v3) * u3);

  return {
    x: catmull(p0.x, p1.x, p2.x, p3.x),
    y: catmull(p0.y, p1.y, p2.y, p3.y),
    z: catmull(p0.z, p1.z, p2.z, p3.z),
  };
}

export const FLY_AROUND_DURATION = 5.4;
export const SWOOP_IN_DURATION = 4.6;

/**
 * Emote #2: Fly Around
 * - Dips gently to prepare (anticipation crouch)
 * - Takes off and flies a big curved 3D loop across the whole screen
 * - Faces direction of travel, banks naturally into turns, flaps faster when speeding up
 * - Uses orthographic scale for 3D depth illusion
 * - Returns and settles smoothly in its exact resting place
 */
export function evaluateFlyAround(
  progress: number,
  bounds: FlightBounds,
): FlightSample {
  const p = clamp(progress, 0, 1);

  if (p <= 0 || p >= 1) {
    return {
      offsetX: 0,
      offsetY: 0,
      offsetZ: 0,
      scale: 1,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      flapSpeed: 1,
      flapAmp: 1,
    };
  }

  // Compute absolute screen targets relative to restX/restY so the loop fills the entire viewport
  // whether resting in the center (Studio) or bottom-right corner (Assistant mode)!
  const marginX = bounds.halfW * 0.68;
  const marginY = bounds.halfH * 0.62;
  const toOffset = (screenX: number, screenY: number, depth: number): Vec3 => ({
    x: screenX - bounds.restX,
    y: screenY - bounds.restY,
    z: depth,
  });

  // Big sweeping curved figure-loop spanning across the full screen
  const waypoints: Vec3[] = [
    { x: 0, y: 0, z: 0 }, // 0: exact rest start
    { x: -bounds.halfW * 0.04, y: -bounds.halfH * 0.14, z: 0.04 }, // 1: anticipation dip
    toOffset(-marginX * 0.48, marginY * 0.34, -0.25), // 2: climbing takeoff left-up
    toOffset(-marginX * 0.88, marginY * 0.72, -0.52), // 3: sweeping wide top-left
    toOffset(0.0, marginY * 0.86, -0.62), // 4: soaring high top-center (slightly further)
    toOffset(marginX * 0.84, marginY * 0.54, -0.22), // 5: banking wide top-right
    toOffset(marginX * 0.62, -marginY * 0.36, 0.34), // 6: swooping lower-right (closer!)
    toOffset(-marginX * 0.42, -marginY * 0.56, 0.42), // 7: gliding across bottom-left (closer!)
    toOffset(-marginX * 0.14, bounds.restY + bounds.halfH * 0.14, 0.12), // 8: curving back toward rest
    { x: 0, y: 0, z: 0 }, // 9: exact rest settle
  ];

  // Smooth time-warp: gentle ease out of anticipation dip, lively cruise, soft settle back into rest
  const s = smootherstep(0, 1, p);
  const pos = evalCatmullRom3(waypoints, s);

  // Finite-difference velocity & acceleration for travel orientation, banking, and speed-linked flapping
  const eps = 0.012;
  const posPrev = evalCatmullRom3(waypoints, clamp(s - eps, 0, 1));
  const posNext = evalCatmullRom3(waypoints, clamp(s + eps, 0, 1));
  const vel = {
    x: (posNext.x - posPrev.x) / (2 * eps),
    y: (posNext.y - posPrev.y) / (2 * eps),
    z: (posNext.z - posPrev.z) / (2 * eps),
  };
  const acc = {
    x: (posNext.x - 2 * pos.x + posPrev.x) / (eps * eps),
    y: (posNext.y - 2 * pos.y + posPrev.y) / (eps * eps),
  };

  const speedXY = Math.hypot(vel.x, vel.y);
  const normSpeed = clamp(speedXY / Math.max(bounds.halfW * 3.2, 1), 0, 1.4);

  // Orientation blend envelope: stays aligned with rest pose at start (p<0.10) and settles cleanly at end (p>0.86)
  const orientEnv =
    smoothstep(0.06, 0.18, p) * (1 - smoothstep(0.82, 0.96, p));

  // Anticipation dip pitch (noses down briefly before launch)
  const dipEnv = Math.sin(clamp(p / 0.16, 0, 1) * Math.PI);
  const dipPitch = 0.28 * dipEnv;

  // Face direction of travel smoothly (yaw toward horizontal velocity, pitch toward climb/dive)
  const desiredYaw = clamp(
    Math.atan2(vel.x, Math.max(bounds.halfW * 1.15, Math.abs(vel.z) * 2.2 + 1.2)),
    -0.85,
    0.85,
  );
  const desiredPitch = clamp(
    -Math.atan2(vel.y, Math.max(bounds.halfW * 1.4, speedXY + 0.5)) * 0.85,
    -0.48,
    0.48,
  );

  // Bank smoothly into turns (cross product of velocity & lateral acceleration + horizontal turn lean)
  const turnCurvature =
    (vel.x * acc.y - vel.y * acc.x) / Math.max(speedXY * speedXY + 1.5, 1.5);
  const desiredBank = clamp(
    -vel.x / Math.max(bounds.halfW * 4.5, 1) * 0.55 +
      clamp(turnCurvature * 0.08, -0.35, 0.35),
    -0.68,
    0.68,
  );

  const rotX = dipPitch + desiredPitch * orientEnv;
  const rotY = desiredYaw * orientEnv;
  const rotZ = desiredBank * orientEnv;

  // Orthographic fake-depth scale: z < 0 is further (smaller), z > 0 is closer (larger)
  const depthScale = Math.exp(pos.z * 0.42);
  // Guarantee exact 1.0 scale at start & finish
  const scaleEnv = smoothstep(0.0, 0.08, p) * (1 - smoothstep(0.92, 1.0, p));
  const scale = lerp(1.0, depthScale, scaleEnv);

  // Flap faster & stronger when speeding up and climbing
  const flapSpeed = 1.0 + normSpeed * 1.35 * orientEnv;
  const flapAmp = 1.0 + normSpeed * 0.45 * orientEnv - 0.18 * dipEnv;

  return {
    offsetX: pos.x,
    offsetY: pos.y,
    offsetZ: pos.z * 1.2,
    scale,
    rotX,
    rotY,
    rotZ,
    flapSpeed,
    flapAmp,
  };
}

/**
 * Emote #3: Swoop In
 * - Flies away getting small (shrinking smoothly via orthographic depth scale)
 * - Turns and rushes toward the viewer getting very large (~2.15x)
 * - Brushes playfully past the viewer with a crisp bank
 * - Curves smoothly back to its exact resting spot and 1.0x scale
 */
export function evaluateSwoopIn(
  progress: number,
  bounds: FlightBounds,
): FlightSample {
  const p = clamp(progress, 0, 1);

  if (p <= 0 || p >= 1) {
    return {
      offsetX: 0,
      offsetY: 0,
      offsetZ: 0,
      scale: 1,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      flapSpeed: 1,
      flapAmp: 1,
    };
  }

  const marginX = bounds.halfW * 0.62;
  const marginY = bounds.halfH * 0.54;
  const toOffset = (screenX: number, screenY: number, depth: number): Vec3 => ({
    x: screenX - bounds.restX,
    y: screenY - bounds.restY,
    z: depth,
  });

  // Depth coordinate controls orthographic scale:
  // depth = -1.6 -> scale ~ 0.36 (tiny far away!)
  // depth = +1.35 -> scale ~ 2.15 (huge close-up brush-past!)
  const waypoints: Vec3[] = [
    { x: 0, y: 0, z: 0 }, // 0: exact rest start
    toOffset(bounds.restX - bounds.halfW * 0.12, bounds.restY + bounds.halfH * 0.16, -0.45), // 1: peels away
    toOffset(-marginX * 0.65, marginY * 0.68, -1.35), // 2: shrinks small in distance
    toOffset(-marginX * 0.25, marginY * 0.52, -1.62), // 3: farthest turnaround point (smallest!)
    toOffset(-marginX * 0.05, marginY * 0.18, -0.35), // 4: accelerates straight toward viewer!
    toOffset(marginX * 0.14, -marginY * 0.04, 1.32), // 5: HUGE close-up rush right past viewer!
    toOffset(marginX * 0.68, -marginY * 0.26, 0.72), // 6: playful brush-past sweep right
    toOffset(bounds.restX + bounds.halfW * 0.18, bounds.restY + bounds.halfH * 0.12, 0.18), // 7: graceful glide back
    { x: 0, y: 0, z: 0 }, // 8: exact rest settle
  ];

  const s = smootherstep(0, 1, p);
  const pos = evalCatmullRom3(waypoints, s);

  const eps = 0.012;
  const posPrev = evalCatmullRom3(waypoints, clamp(s - eps, 0, 1));
  const posNext = evalCatmullRom3(waypoints, clamp(s + eps, 0, 1));
  const vel = {
    x: (posNext.x - posPrev.x) / (2 * eps),
    y: (posNext.y - posPrev.y) / (2 * eps),
    z: (posNext.z - posPrev.z) / (2 * eps),
  };

  const speed = Math.hypot(vel.x, vel.y, vel.z * bounds.halfW * 0.6);
  const normSpeed = clamp(speed / Math.max(bounds.halfW * 3.6, 1), 0, 1.6);

  const orientEnv =
    smoothstep(0.05, 0.16, p) * (1 - smoothstep(0.84, 0.97, p));

  // When flying away (p ~ 0.12..0.38, vel.z < 0), turns slightly away;
  // when rushing forward (p ~ 0.42..0.72, vel.z > 0), faces forward dramatically and banks as it brushes past!
  const awayTurn =
    smoothstep(0.08, 0.24, p) * (1 - smoothstep(0.32, 0.48, p));
  const rushPhase =
    smoothstep(0.42, 0.56, p) * (1 - smoothstep(0.68, 0.84, p));

  const rotY =
    (clamp(vel.x / Math.max(bounds.halfW * 3.5, 1), -0.65, 0.65) -
      awayTurn * 0.75) *
    orientEnv;
  const rotX =
    (clamp(-vel.y / Math.max(bounds.halfH * 4.5, 1), -0.45, 0.45) +
      rushPhase * 0.18) *
    orientEnv;
  // Dramatic playful wing bank while brushing right past the viewer
  const rotZ =
    (clamp(-vel.x / Math.max(bounds.halfW * 3.6, 1), -0.58, 0.58) -
      rushPhase * 0.46) *
    orientEnv;

  // Fake orthographic depth scale: small (~0.36) when far, huge (~2.15) on brush-past!
  const depthScale = Math.exp(pos.z * 0.62);
  const scaleEnv = smoothstep(0.0, 0.06, p) * (1 - smoothstep(0.92, 1.0, p));
  const scale = lerp(1.0, depthScale, scaleEnv);

  const flapSpeed = 1.0 + normSpeed * 1.45 * orientEnv;
  const flapAmp = 1.0 + normSpeed * 0.42 * orientEnv;

  return {
    offsetX: pos.x,
    offsetY: pos.y,
    offsetZ: pos.z * 1.4,
    scale,
    rotX,
    rotY,
    rotZ,
    flapSpeed,
    flapAmp,
  };
}
