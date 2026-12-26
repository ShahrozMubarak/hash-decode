/** Welcome-only choreography. The original Portal Slash emote remains unchanged. */
export const HERO_ARRIVAL_PORTAL_MS = 1510;
export const HERO_ARRIVAL_PHASE_EMERGING_MS = 1980;
export const HERO_ARRIVAL_SETTLED_MS = 2600;
const EMERGE_MS = 1740;
const PEAK_MS = 2380;
const smooth = (start: number, end: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - start) / (end - start)));
  return t * t * (3 - 2 * t);
};

/** Check live motion policy before starting or continuing welcome choreography. */
export function allowHeroArrival(policy: { reduced: boolean; economy: boolean; motionOff: boolean }): boolean {
  return !policy.reduced && !policy.economy && !policy.motionOff;
}

export function sampleHeroArrival(elapsedMs: number) {
  const time = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  // The portal opens on the existing BUILD/card schedule. The rig starts as a
  // tiny point behind the same portal, then eases forward and gently settles.
  const emerge = smooth(EMERGE_MS, PEAK_MS, time);
  const settle = smooth(PEAK_MS, HERO_ARRIVAL_SETTLED_MS, time);
  const scale = 1.04 * emerge - .04 * settle;
  const travel = smooth(EMERGE_MS, HERO_ARRIVAL_SETTLED_MS, time);
  const arc = Math.sin(Math.PI * travel);
  const portalAlpha = smooth(HERO_ARRIVAL_PORTAL_MS, 1695, time) * (1 - smooth(2190, 2380, time));
  return {
    phase: time < HERO_ARRIVAL_PORTAL_MS ? 'waiting' : time < HERO_ARRIVAL_PHASE_EMERGING_MS ? 'portal' : time < HERO_ARRIVAL_SETTLED_MS ? 'emerging' : 'settled',
    visible: scale > .015,
    scale: Math.max(.001, scale),
    y: .22 * (1 - travel) + .055 * arc,
    z: -.3 * (1 - travel) + .08 * arc,
    pitch: .06 * arc,
    yaw: -.12 * (1 - travel),
    scytheRotZ: -.18 * arc,
    cloakRippleBoost: .055 * arc,
    portalAlpha,
  };
}
