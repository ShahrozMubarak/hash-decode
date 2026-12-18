export type IslandVariant =
  | 'idle'
  | 'face-scan'
  | 'music'
  | 'split'
  | 'activity'
  | 'message'
  | 'call'
  | 'timer';

export type IslandDockMode = 'slide-down' | 'persistent';

export interface IslandPayload {
  id: string;
  variant: IslandVariant;
  title?: string;
  subtitle?: string;
  metric?: string;
  accent?: string;
  durationMs?: number | null;
  scanStatus?: 'scanning' | 'verified';
  isPlaying?: boolean;
  progress?: number;
}

export interface IslandGeometry {
  width: number;
  height: number;
  borderRadius: number;
  isSplit: boolean;
  splitMainWidth?: number;
  splitBubbleSize?: number;
  splitGap?: number;
}

export interface IslandState {
  visible: boolean;
  dockMode: IslandDockMode;
  active: IslandPayload;
  historyCount: number;
}

export const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.9,
};

export const APPLE_CONTENT_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.8,
};

export const IDLE_PAYLOAD: IslandPayload = {
  id: 'idle',
  variant: 'idle',
  durationMs: null,
};

const BASE_GEOMETRIES: Record<IslandVariant, IslandGeometry> = {
  idle: {
    width: 126,
    height: 36,
    borderRadius: 999,
    isSplit: false,
  },
  'face-scan': {
    width: 122,
    height: 122,
    borderRadius: 36,
    isSplit: false,
  },
  music: {
    width: 344,
    height: 170,
    borderRadius: 38,
    isSplit: false,
  },
  split: {
    width: 274,
    height: 46,
    borderRadius: 999,
    isSplit: true,
    splitMainWidth: 204,
    splitBubbleSize: 46,
    splitGap: 24,
  },
  activity: {
    width: 288,
    height: 46,
    borderRadius: 999,
    isSplit: false,
  },
  message: {
    width: 336,
    height: 76,
    borderRadius: 30,
    isSplit: false,
  },
  call: {
    width: 344,
    height: 82,
    borderRadius: 41,
    isSplit: false,
  },
  timer: {
    width: 254,
    height: 50,
    borderRadius: 999,
    isSplit: false,
  },
};

/**
 * Resolves exact responsive dimensions for any popup variant while clamping cleanly
 * inside narrow mobile viewports (e.g. 390px) with 24px horizontal breathing room.
 */
export function resolveIslandGeometry(
  variant: IslandVariant,
  viewportWidth: number,
): IslandGeometry {
  const base = BASE_GEOMETRIES[variant] ?? BASE_GEOMETRIES.idle;
  const safeViewport = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1440;
  const maxAllowedWidth = Math.max(120, Math.floor(safeViewport - 24));

  if (!base.isSplit) {
    return {
      ...base,
      width: Math.min(base.width, maxAllowedWidth),
    };
  }

  const totalWidth = Math.min(base.width, maxAllowedWidth);
  const bubble = base.splitBubbleSize ?? 46;
  const gap = base.splitGap ?? 24;
  const mainWidth = Math.max(110, totalWidth - bubble - gap);

  return {
    ...base,
    width: mainWidth + bubble + gap,
    splitMainWidth: mainWidth,
    splitBubbleSize: bubble,
    splitGap: gap,
  };
}

/**
 * Automatically selects the ideal Dynamic Island shape based on message text
 * when callers invoke show({ title, subtitle }) with variant = 'auto'.
 */
export function inferVariantFromText(title = '', subtitle = ''): IslandVariant {
  const combined = `${title} ${subtitle}`.toLowerCase();
  if (/face\s*id|biometric|verify|unlock|auth|scan/.test(combined)) {
    return 'face-scan';
  }
  if (/play|music|song|track|album|audio|podcast|spotify|echo|glow/.test(combined)) {
    return 'music';
  }
  if (/call|ringing|incoming|voice|facetime/.test(combined)) {
    return 'call';
  }
  if (/mi\b|km\b|eta|ride|bike|cycl|deliver|route|walk|run|nav/.test(combined)) {
    return 'activity';
  }
  if (/timer|countdown|alarm|min\b|sec\b|stopwatch/.test(combined)) {
    return 'timer';
  }
  if (/split|dual|background|return|back/.test(combined)) {
    return 'split';
  }
  return 'message';
}

export type IslandAction =
  | { type: 'SHOW'; payload: Omit<IslandPayload, 'id'> & { id?: string } }
  | { type: 'PATCH_ACTIVE'; patch: Partial<IslandPayload> }
  | { type: 'DISMISS' }
  | { type: 'SET_DOCK_MODE'; dockMode: IslandDockMode };

export function createInitialIslandState(dockMode: IslandDockMode = 'persistent'): IslandState {
  return {
    visible: dockMode === 'persistent',
    dockMode,
    active: IDLE_PAYLOAD,
    historyCount: 0,
  };
}

export function islandReducer(state: IslandState, action: IslandAction): IslandState {
  switch (action.type) {
    case 'SHOW': {
      const nextCount = state.historyCount + 1;
      const nextPayload: IslandPayload = {
        ...action.payload,
        id: action.payload.id ?? `island-${nextCount}`,
      };
      return {
        ...state,
        visible: true,
        active: nextPayload,
        historyCount: nextCount,
      };
    }
    case 'PATCH_ACTIVE': {
      return {
        ...state,
        active: {
          ...state.active,
          ...action.patch,
        },
      };
    }
    case 'DISMISS': {
      if (state.dockMode === 'slide-down') {
        return {
          ...state,
          visible: false,
          active: IDLE_PAYLOAD,
        };
      }
      return {
        ...state,
        visible: true,
        active: IDLE_PAYLOAD,
      };
    }
    case 'SET_DOCK_MODE': {
      const isIdle = state.active.variant === 'idle';
      return {
        ...state,
        dockMode: action.dockMode,
        visible: action.dockMode === 'persistent' ? true : !isIdle,
      };
    }
    default:
      return state;
  }
}

/**
 * Formats seconds into crisp tabular MM:SS for timer popups.
 */
export function formatIslandTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
