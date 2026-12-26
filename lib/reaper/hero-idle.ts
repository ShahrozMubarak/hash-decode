import type {EmoteName} from './emotes';

/** Only the existing user-owned hero rig emotes. Manual reactions keep their own sequence. */
const AUTOMATIC_EMOTES: readonly EmoteName[] = [
 'portalSlash','glitchTeleport','soulFly','scytheSpin','bugHunt',
 'hello','think','laugh','error','sleep',
];
export const HERO_IDLE_WAIT_SEC=7;
export type HeroIdleState={idleSec:number;nextIndex:number};
export function createHeroIdleState():HeroIdleState{return {idleSec:0,nextIndex:0};}
export function resetHeroIdleWait(state:HeroIdleState){state.idleSec=0;}

/**
 * Uses the existing render tick, not a second timer or frame loop. Busy/disabled
 * frames reset the standing wait; invisible frames pause it. Bounded dt avoids
 * launching a new action immediately after an inactive tab or stalled frame.
 */
export function stepHeroIdle(state:HeroIdleState,dtSec:number,frame:{enabled:boolean;visible:boolean;standing:boolean}):EmoteName|null{
 if(!frame.enabled||!frame.standing){resetHeroIdleWait(state);return null;}
 if(!frame.visible)return null;
 state.idleSec+=Number.isFinite(dtSec)?Math.max(0,Math.min(.08,dtSec)):0;
 if(state.idleSec+1e-9<HERO_IDLE_WAIT_SEC)return null;
 resetHeroIdleWait(state);
 const emote=AUTOMATIC_EMOTES[state.nextIndex];
 state.nextIndex=(state.nextIndex+1)%AUTOMATIC_EMOTES.length;
 return emote;
}
