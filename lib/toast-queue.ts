export type ToastKind = 'success' | 'error' | 'info';
export type ToastInput = { type: ToastKind; message: string; title?: string; duration?: number };
export type ToastItem = Omit<ToastInput, 'duration'> & { id: number; duration: number };
export type ToastView = { item: ToastItem; phase: 'visible' | 'leaving' } | null;

const trim = (value: unknown, size: number) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, size) : '';

export function normalizeToast(input: unknown): Omit<ToastItem, 'id'> | null {
  if (!input || typeof input !== 'object') return null;
  const source = input as Partial<ToastInput>;
  const message = trim(source.message, 240);
  if (!message) return null;
  const type = source.type === 'success' || source.type === 'error' ? source.type : 'info';
  const title = trim(source.title, 52) || undefined;
  const duration = typeof source.duration === 'number' && Number.isFinite(source.duration) ?
    Math.min(6000, Math.max(2200, source.duration)) : type === 'error' ? 3400 : 2600;
  return { type, message, title, duration };
}

const same = (a: Omit<ToastItem, 'id'>, b: Omit<ToastItem, 'id'>) =>
  a.type === b.type && a.message === b.message && a.title === b.title;

// One capsule at a time; two pending max, duplicates are ignored. The caller owns
// state presentation; timers and pending entries are disposed as a unit.
export function createToastQueue(
  publish: (view: ToastView) => void,
  reduced: () => boolean,
) {
  let serial = 0;
  let current: ToastItem | null = null;
  let pending: ToastItem[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  function next() {
    if (stopped) return;
    current = pending.shift() ?? null;
    if (!current) { publish(null); return; }
    publish({ item: current, phase: 'visible' });
    timer = setTimeout(leave, current.duration);
  }
  function leave() {
    if (stopped || !current) return;
    if (reduced()) { next(); return; }
    publish({ item: current, phase: 'leaving' });
    timer = setTimeout(next, 200);
  }
  function push(input: unknown) {
    if (stopped) return;
    const normalized = normalizeToast(input);
    if (!normalized || (current && same(current, normalized)) || pending.some(item => same(item, normalized))) return;
    const item = { ...normalized, id: ++serial };
    if (pending.length === 2) pending.shift();
    pending.push(item);
    if (!current) next();
  }
  function dispose() {
    stopped = true;
    clearTimeout(timer);
    current = null;
    pending = [];
  }
  return { push, dispose };
}
