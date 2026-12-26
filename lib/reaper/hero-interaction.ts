import type {EmoteName} from './emotes';

/** Preserve the original demo's five tap reactions, then expose its other five without toolbar UI. */
const HERO_REACTIONS: readonly EmoteName[] = [
 'laugh','hello','scytheSpin','bugHunt','error',
 'think','sleep','glitchTeleport','portalSlash','soulFly',
];
const WIDE = new Set<EmoteName>(['soulFly','glitchTeleport','portalSlash','bugHunt']);
export const isWideHeroEmote=(emote:EmoteName|null):boolean=>emote!==null&&WIDE.has(emote);

export function pickHeroReaction(tapCount:number):EmoteName {
 return HERO_REACTIONS[Math.abs(Math.floor(tapCount)) % HERO_REACTIONS.length];
}

/** Gently widen the embedded framing as the original flight/teleport choreography unfolds. */
export function heroFramingScale(emote:EmoteName|null,progress:number,halfWidth:number):number {
 if(!emote||!WIDE.has(emote))return 1;
 const narrowScale=Math.max(.64,Math.min(1,halfWidth/3.05));
 const envelope=Math.min(1, Math.max(0, Math.sin(Math.PI*progress))*2.5);
 return 1-(1-narrowScale)*envelope;
}

/** The original Soul Fly loops around a full-screen stage; lift that loop through the landing hero. */
export function heroFlightLift(emote:EmoteName|null,progress:number):number {
 if(emote!=='soulFly')return 0;
 const t=Math.max(0,Math.min(1,(progress-.14)/.74));
 return Math.sin(Math.PI*t)*1.15;
}
