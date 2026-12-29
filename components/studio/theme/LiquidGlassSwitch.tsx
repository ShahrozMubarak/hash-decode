import { MouseEvent, useRef } from 'react';
import type { InkOrigin, ThemeMode } from './inkTransition';

export interface LiquidGlassSwitchProps {
  theme: ThemeMode;
  onToggle: (origin: InkOrigin) => void;
  disabled?: boolean;
  size?: 'hero' | 'compact';
}

/**
 * Oversized Liquid Glass Frosted-Lens Theme Switch matching the reference design:
 * - Translucent frosted pill track with specular upper edge & soft lower light bloom
 * - Oversized circular liquid-glass refracting dome overflowing the pill height
 * - Internal curved meniscus refraction highlight + glowing Sun / Moon morph
 */
export function LiquidGlassSwitch({
  theme,
  onToggle,
  disabled = false,
  size = 'hero',
}: LiquidGlassSwitchProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const isDark = theme === 'dark';

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      // Originate the ink bleed directly from the liquid-glass lens center
      const lensX = isDark ? rect.right - rect.height * 0.55 : rect.left + rect.height * 0.55;
      const lensY = rect.top + rect.height * 0.5;
      onToggle({ x: lensX, y: lensY });
    } else {
      onToggle({ x: e.clientX, y: e.clientY });
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      role="switch"
      data-hd-theme-switch
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      disabled={disabled}
      onClick={handleClick}
      className={`liquid-switch ${isDark ? 'is-dark' : 'is-light'} ${
        size === 'compact' ? 'is-compact' : 'is-hero'
      }`}
    >
      {/* Diffused underglow halo directly beneath the frosted glass track */}
      <span className="liquid-switch-glow" aria-hidden="true" />

      {/* Horizontal frosted-glass pill track */}
      <span className="liquid-switch-track" aria-hidden="true">
        <span className="liquid-switch-label liquid-switch-label-light">Light</span>
        <span className="liquid-switch-label liquid-switch-label-dark">Dark</span>
      </span>

      {/* Oversized refracting liquid-glass bubble lens (overflows pill top/bottom) */}
      <span className="liquid-switch-lens" aria-hidden="true">
        {/* Inner curved meniscus rim where the pill body refracts through the dome */}
        <span className="liquid-switch-meniscus" />
        {/* Crisp upper-left and lower-right Fresnel specular arcs */}
        <span className="liquid-switch-specular" />

        {/* Glowing Sun icon (Light state) */}
        <svg
          className="liquid-switch-icon liquid-switch-sun"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="16" cy="16" r="5.6" fill="currentColor" />
          <g stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
            <line x1="16" y1="4.4" x2="16" y2="7.4" />
            <line x1="16" y1="24.6" x2="16" y2="27.6" />
            <line x1="4.4" y1="16" x2="7.4" y2="16" />
            <line x1="24.6" y1="16" x2="27.6" y2="16" />
            <line x1="7.8" y1="7.8" x2="9.9" y2="9.9" />
            <line x1="22.1" y1="22.1" x2="24.2" y2="24.2" />
            <line x1="24.2" y1="7.8" x2="22.1" y2="9.9" />
            <line x1="9.9" y1="22.1" x2="7.8" y2="24.2" />
          </g>
        </svg>

        {/* Glowing Crescent Moon icon (Dark state) */}
        <svg
          className="liquid-switch-icon liquid-switch-moon"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M24.2 19.8A9.8 9.8 0 0 1 12.2 7.8a9.8 9.8 0 1 0 12 12Z"
            fill="currentColor"
          />
          <circle cx="23.2" cy="9.2" r="1.65" fill="currentColor" />
        </svg>
      </span>
    </button>
  );
}
