import * as THREE from 'three';
import {readPerformanceTier,watchPerformanceTier} from '../performance-tier';
import { createMantaRig } from './rig';
import { mantaPixelRatio } from './quality';
import {
  LOOP_STATES, REACTION_NAMES, REACTION_DURATIONS,
  evaluateLoopPose, applyReactionToPose, blendMantaPoses,
  type MantaReactionName, type MantaLoopState,
} from './emotes';
import { evaluateFlyAround, evaluateSwoopIn, type FlightBounds, type FlightSample } from './flight';

const neutral: FlightSample = {
  offsetX: 0, offsetY: 0, offsetZ: 0, scale: 1,
  rotX: 0, rotY: 0, rotZ: 0, flapSpeed: 1, flapAmp: 1,
};
type MantaMode = MantaReactionName | MantaLoopState;
// All five archived one-shot reactions, then all four original loop states.
// One-shot durations/poses are the archived originals; loops persist only when activated.
const cycle: readonly MantaMode[] = [
  ...REACTION_NAMES, ...LOOP_STATES.filter((state) => state !== 'Glide'), 'Glide',
];
const isReaction = (mode: MantaMode): mode is MantaReactionName =>
  (REACTION_NAMES as readonly MantaMode[]).includes(mode);
const isFlight = (mode: MantaMode): boolean => mode === 'Fly Around' || mode === 'Swoop In';

/**
 * Exact original rig, poses and spline choreography in one tiny transparent canvas.
 * Translate/scale that canvas's fixed button using the original world offsets, rather
 * than rendering a viewport-sized WebGL scene. Underlying content is always clickable.
 */
export function mountMantaShowcase(
  container: HTMLElement,
  signal: AbortSignal,
  ready: () => void,
  unavailable: () => void,
  modeChanged: (mode: MantaMode) => void,
) {
  if (signal.aborted) return;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    // Some constrained implementations cannot allocate MSAA; retain the
    // existing transparent renderer rather than losing the mascot entirely.
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' }); }
    catch { unavailable(); return; }
  }

  let software = false;
  let integratedIntel = false;
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    software = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(String(gpu));
    integratedIntel = /Intel/i.test(String(gpu));
  } catch { /* Debug metadata is optional. */ }
  const mobile = window.matchMedia('(pointer: coarse), (max-width: 640px)');
  let policyEconomy=readPerformanceTier()==='economy';
  const economical = software || integratedIntel || mobile.matches || policyEconomy;
  renderer.setClearColor(0xffffff, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-manta-canvas', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.05, 80);
  camera.position.set(1.55, 0.45, 10.6);
  camera.lookAt(0, 0.62, -0.32);
  let rig: ReturnType<typeof createMantaRig>;
  try {
    rig = createMantaRig(renderer.capabilities.getMaxAnisotropy?.() ?? 4, economical ? 512 : 1024, 'pearl');
  } catch { renderer.dispose(); unavailable(); return; }
  rig.root.position.set(0, .96, 0);
  scene.add(rig.root);
  container.appendChild(canvas);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bounds: FlightBounds = { halfW: 3, halfH: 1.75, restX: 0, restY: .96, restScale: 1 };
  const gaze = new THREE.Vector2();
  const gazeGoal = new THREE.Vector2();
  let disposed = false;
  let contextLost = false;
  let phase = .55;
  let activeReaction: MantaReactionName | null = null;
  let reactionElapsed = 0;
  let loop: MantaLoopState = 'Glide';
  let loopPlaying = false;
  let current: MantaMode = 'Glide';
  let cycleIndex = 0;
  let raf = 0;
  let last = 0;
  let renderReady = false;
  let width = 0, height = 0;
  let viewportW = 1, viewportH = 1;
  let restCX = 0, restCY = 0;
  let unitsPerPx = 1;
  let staticReaction: MantaReactionName | null = null;
  const frameInterval = ()=>software ? 100 : economical || policyEconomy ? 1000 / 20 : 1000 / 30;

  const canRender = () => !disposed && !contextLost && !document.hidden;
  const hasMotion = () => !motion.matches && (activeReaction !== null || loopPlaying);
  function settlePosition() {
    container.style.transform = '';
    container.style.willChange = '';
    container.dataset.mantaMoving = 'false';
  }
  const setMode = (mode: MantaMode, state: 'reaction' | 'loop' | 'static' | 'rest') => {
    current = mode;
    container.dataset.mantaActive = mode;
    container.dataset.mantaState = state;
    modeChanged(mode);
  };
  const updateSize = () => {
    // Resize only, never read layout on animation frames.
    settlePosition();
    const box = container.getBoundingClientRect();
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    restCX = box.left + box.width / 2;
    restCY = box.top + box.height / 2;
    viewportW = Math.max(1, window.innerWidth);
    viewportH = Math.max(1, window.innerHeight);
    const ratio = mantaPixelRatio(width, height, window.devicePixelRatio || 1, software || integratedIntel || mobile.matches || policyEconomy);
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    unitsPerPx = Math.max(6.5 / width, 4.5 / height);
    const halfW = width * unitsPerPx / 2, halfH = height * unitsPerPx / 2;
    camera.left = -halfW; camera.right = halfW;
    camera.top = halfH; camera.bottom = -halfH;
    camera.updateProjectionMatrix();
    // Original whole-screen splines use absolute target points relative to the rest.
    bounds.halfW = viewportW * unitsPerPx / 2;
    bounds.halfH = viewportH * unitsPerPx / 2;
    bounds.restX = (restCX - viewportW / 2) * unitsPerPx;
    bounds.restY = (viewportH / 2 - restCY) * unitsPerPx;
  };

  function positionFlight(sample: FlightSample) {
    if (!activeReaction || !isFlight(activeReaction) || motion.matches) {
      settlePosition();
      return;
    }
    // Original depth scale on the compositor, keeping the tiny fixed renderer unclipped.
    const navSafeTop = Math.max(0, restCY - height / 2 - 8);
    const viewportScale = Math.min((viewportW - 8) / width, (viewportH - navSafeTop - 8) / height);
    const scale = THREE.MathUtils.clamp(sample.scale, .34, Math.max(.34, Math.min(2.2, viewportScale)));
    const halfX = width * scale / 2, halfY = height * scale / 2;
    const edge = 4;
    const x = THREE.MathUtils.clamp(restCX + sample.offsetX / unitsPerPx,
      halfX + edge, Math.max(halfX + edge, viewportW - halfX - edge));
    const y = THREE.MathUtils.clamp(restCY - sample.offsetY / unitsPerPx,
      navSafeTop + halfY + edge, Math.max(navSafeTop + halfY + edge, viewportH - halfY - edge));
    container.style.willChange = 'transform';
    container.style.transform = `translate3d(${x - restCX}px,${y - restCY}px,0) scale(${scale})`;
    container.dataset.mantaMoving = 'true';
  }

  function draw(delta: number) {
    if (!canRender() || width <= 1 || height <= 1) return;
    const dt = motion.matches ? 0 : Math.min(.15, Math.max(0, delta));
    if (activeReaction && !motion.matches) {
      reactionElapsed += dt;
      if (reactionElapsed >= REACTION_DURATIONS[activeReaction]) {
        activeReaction = null; reactionElapsed = 0;
        loop = 'Glide'; loopPlaying = false;
        settlePosition(); setMode('Glide', 'rest');
      }
    }
    let sample = neutral;
    let progress = 0;
    if (activeReaction) {
      progress = reactionElapsed / REACTION_DURATIONS[activeReaction];
      if (activeReaction === 'Fly Around') sample = evaluateFlyAround(progress, bounds);
      else if (activeReaction === 'Swoop In') sample = evaluateSwoopIn(progress, bounds);
    }
    positionFlight(sample);
    // The CSS translation/scale realizes screen flight; original 3D banking and wing speed stay in the rig.
    rig.applyFlight({ ...sample, offsetX: 0, offsetY: 0, offsetZ: 0, scale: 1 });
    phase += dt * sample.flapSpeed;
    let pose = evaluateLoopPose(loop, phase, { flapAmp: sample.flapAmp });
    if (activeReaction && !isFlight(activeReaction)) {
      const original = applyReactionToPose(evaluateLoopPose('Glide', phase), activeReaction, progress);
      const a = Math.min(1, progress / .14) * Math.min(1, (1 - progress) / .16);
      pose = blendMantaPoses(pose, original, a * a * (3 - 2 * a));
    } else if (staticReaction && !isFlight(staticReaction)) {
      // Reduced motion: an original expressive still, no spin/translation/loop.
      pose = applyReactionToPose(evaluateLoopPose('Glide', phase), staticReaction, .5);
    }
    gaze.lerp(gazeGoal, 1 - Math.exp(-12 * Math.max(dt, .016)));
    const gX = THREE.MathUtils.lerp(gaze.x, pose.gazeOverrideX, pose.gazeOverrideWeight);
    const gY = THREE.MathUtils.lerp(gaze.y, pose.gazeOverrideY, pose.gazeOverrideWeight);
    rig.applyPose(pose);
    rig.setGazeEuler(-.11 * gY, .16 * gX);
    rig.root.updateMatrixWorld(true);
    renderer.render(scene, camera);
    if (!renderReady) { renderReady = true; ready(); }
  }

  function tick(time: number) {
    raf = 0;
    if (!canRender() || !hasMotion()) return;
    if (!last || time - last >= frameInterval()) {
      draw(last ? (time - last) / 1000 : 0);
      last = time;
    }
    if (hasMotion()) raf = requestAnimationFrame(tick);
    else last = 0;
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; last = 0;
  }
  function schedule() {
    if (!canRender() || !hasMotion()) { stop(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function reset() {
    activeReaction = null; staticReaction = null; reactionElapsed = 0;
    loop = 'Glide'; loopPlaying = false;
    settlePosition(); setMode('Glide', 'rest'); stop();
  }
  const sizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    // A viewport change during flight returns to the new safe resting anchor.
    if (activeReaction && isFlight(activeReaction)) reset();
    updateSize(); if (canRender()) draw(0); schedule();
  });
  const onResize = () => {
    if (disposed) return;
    if (activeReaction && isFlight(activeReaction)) reset();
    updateSize(); if (canRender()) draw(0); schedule();
  };
  const onVisibility = () => {
    if (!canRender()) { stop(); return; }
    draw(0); schedule();
  };
  const onMotion = () => { reset(); if (canRender()) draw(0); };
  const onPointer = (event: PointerEvent) => {
    if (!canRender() || motion.matches || event.pointerType === 'touch' || activeReaction) return;
    const box = container.getBoundingClientRect();
    gazeGoal.set((event.clientX - box.left) / box.width * 2 - 1,
      1 - (event.clientY - box.top) / box.height * 2).clampLength(0, 1);
    if (!hasMotion()) draw(0);
  };
  const onLeave = () => {
    gazeGoal.set(0, 0);
    if (!hasMotion() && canRender()) draw(0);
  };
  const playNext = () => {
    if (!canRender() || activeReaction) return; // finish exact original one-shot before advancing
    const next = cycle[cycleIndex];
    cycleIndex = (cycleIndex + 1) % cycle.length;
    staticReaction = null;
    if (isReaction(next)) {
      loop = 'Glide'; loopPlaying = false;
      if (motion.matches) {
        staticReaction = next; setMode(next, 'static'); draw(0); return;
      }
      reactionElapsed = 0; activeReaction = next;
      setMode(next, 'reaction');
    } else {
      loop = next; loopPlaying = !motion.matches;
      setMode(next, motion.matches ? 'static' : 'loop');
    }
    draw(0); schedule();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    reset(); if (canRender()) draw(0);
  };
  const onLost = (event: Event) => {
    event.preventDefault(); contextLost = true;
    reset(); unavailable();
  };
  const onRestore = () => {
    contextLost = false; renderReady = false;
    updateSize(); if (canRender()) draw(0); schedule();
  };

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', onResize, { passive: true });
  mobile.addEventListener('change', onResize);
  const stopPerformance=watchPerformanceTier(()=>{policyEconomy=readPerformanceTier()==='economy';onResize();});
  motion.addEventListener('change', onMotion);
  container.addEventListener('pointermove', onPointer, { passive: true });
  container.addEventListener('pointerleave', onLeave);
  container.addEventListener('click', playNext);
  container.addEventListener('keydown', onKey);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestore);
  sizeObserver.observe(container);
  setMode(current, 'rest'); updateSize(); draw(0);

  function dispose() {
    if (disposed) return;
    disposed = true; stopPerformance(); stop(); settlePosition();
    sizeObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('resize', onResize);
    mobile.removeEventListener('change', onResize);
    motion.removeEventListener('change', onMotion);
    container.removeEventListener('pointermove', onPointer);
    container.removeEventListener('pointerleave', onLeave);
    container.removeEventListener('click', playNext);
    container.removeEventListener('keydown', onKey);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestore);
    rig.dispose(); renderer.dispose(); canvas.remove();
  }
  signal.addEventListener('abort', dispose, { once: true });
  if (signal.aborted) dispose();
}
