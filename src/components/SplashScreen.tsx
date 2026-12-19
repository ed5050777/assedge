import React, { useEffect, useState, useCallback } from 'react';

/**
 * SPLASH SCREEN CONFIGURATION
 * Easily modify duration, session persistence, or enable/disable flag.
 */
export const SPLASH_CONFIG = {
  SPLASH_ENABLED: true,
  SPLASH_DURATION_MS: 2000,
  SPLASH_ONCE_PER_SESSION: true,
  SESSION_KEY: 'assedge_splash_shown',
};

export interface SplashScreenProps {
  onComplete?: () => void;
  forceShow?: boolean;
}

/**
 * Check whether the splash screen should be shown for the current session.
 */
export function shouldShowSplashScreen(): boolean {
  if (!SPLASH_CONFIG.SPLASH_ENABLED) {
    return false;
  }
  if (!SPLASH_CONFIG.SPLASH_ONCE_PER_SESSION) {
    return true;
  }
  try {
    return !sessionStorage.getItem(SPLASH_CONFIG.SESSION_KEY);
  } catch {
    // Gracefully handle disabled or unavailable sessionStorage
    return true;
  }
}

/**
 * Mark the splash screen as shown in sessionStorage.
 */
export function markSplashScreenShown(): void {
  try {
    sessionStorage.setItem(SPLASH_CONFIG.SESSION_KEY, 'true');
  } catch {
    // Gracefully handle unavailable sessionStorage
  }
}

/**
 * Clear splash screen session flag (e.g. on explicit logout).
 */
export function resetSplashScreenSession(): void {
  try {
    sessionStorage.removeItem(SPLASH_CONFIG.SESSION_KEY);
  } catch {
    // Gracefully handle unavailable sessionStorage
  }
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete, forceShow }) => {
  const [isVisible, setIsVisible] = useState(true);

  const handleComplete = useCallback(() => {
    setIsVisible(false);
    markSplashScreenShown();
    if (onComplete) {
      onComplete();
    }
  }, [onComplete]);

  useEffect(() => {
    // Primary animation completion timer (2000ms)
    const timer = setTimeout(() => {
      handleComplete();
    }, SPLASH_CONFIG.SPLASH_DURATION_MS);

    // Fail-safe timeout to prevent splash from ever blocking the application
    const failsafe = setTimeout(() => {
      handleComplete();
    }, SPLASH_CONFIG.SPLASH_DURATION_MS + 500);

    // Escape key listener as an emergency accessibility/manual bypass
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      clearTimeout(failsafe);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleComplete]);

  if (!isVisible && !forceShow) {
    return null;
  }

  return (
    <div
      id="assedge-splash-screen"
      role="dialog"
      aria-label="Assedge by REFUMO Splash Screen"
      aria-modal="true"
      className="assedge-splash-overlay fixed inset-0 z-[99999] flex flex-col items-center justify-center select-none overflow-hidden"
      style={{
        backgroundColor: '#0D0D0D',
      }}
    >
      <style>{`
        /* Assedge by REFUMO Splash Screen Keyframes & Isolated Styles */

        /* 1. Overlay Fade Out: 1.66s to 2.00s (0.34s duration) */
        @keyframes assedgeSplashFadeOut {
          0% {
            opacity: 1;
            pointer-events: auto;
          }
          100% {
            opacity: 0;
            pointer-events: none;
            visibility: hidden;
          }
        }

        /* 2. Open-Square Frame Draw: 0.00s to 0.58s (0.58s duration) */
        @keyframes assedgeFrameDraw {
          0% {
            stroke-dashoffset: 1200;
            opacity: 0.1;
          }
          15% {
            opacity: 1;
          }
          100% {
            stroke-dashoffset: 0;
            opacity: 1;
          }
        }

        /* 3. Assedge Lettering 3D Reveal: 0.42s to 0.85s (0.43s duration) */
        @keyframes assedgeTextReveal {
          0% {
            opacity: 0;
            transform: translateY(12px) scale(0.97);
            filter: blur(4px);
          }
          60% {
            opacity: 0.9;
            filter: blur(1px);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }

        /* 4. Subtitle BY REFUMO Fade In: 0.84s to 1.27s (0.43s duration) */
        @keyframes assedgeSubtitleReveal {
          0% {
            opacity: 0;
            transform: translateY(6px);
            letter-spacing: 0.22em;
          }
          100% {
            opacity: 0.95;
            transform: translateY(0);
            letter-spacing: 0.38em;
          }
        }

        .assedge-splash-overlay {
          animation: assedgeSplashFadeOut 0.34s cubic-bezier(0.16, 1, 0.3, 1) 1.66s forwards;
          will-change: opacity;
        }

        .assedge-splash-frame {
          stroke-dasharray: 1200;
          stroke-dashoffset: 1200;
          animation: assedgeFrameDraw 0.58s cubic-bezier(0.25, 1, 0.5, 1) 0.00s forwards;
          will-change: stroke-dashoffset;
        }

        .assedge-splash-text {
          opacity: 0;
          animation: assedgeTextReveal 0.43s cubic-bezier(0.16, 1, 0.3, 1) 0.42s forwards;
          will-change: opacity, transform, filter;
        }

        .assedge-splash-subtitle {
          opacity: 0;
          animation: assedgeSubtitleReveal 0.43s cubic-bezier(0.16, 1, 0.3, 1) 0.84s forwards;
          will-change: opacity, transform, letter-spacing;
        }

        /* 3D Depth Typography Effect */
        .assedge-3d-title {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          font-weight: 800;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          background: linear-gradient(180deg, #FFFFFF 0%, #E4E4E7 55%, #A1A1AA 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.9))
                  drop-shadow(0 6px 12px rgba(0, 0, 0, 0.8))
                  drop-shadow(0 1px 1px rgba(255, 255, 255, 0.25));
          text-shadow: 0 1px 0 #71717A,
                       0 2px 0 #52525B,
                       0 3px 0 #3F3F46,
                       0 4px 10px rgba(0, 0, 0, 0.85);
        }

        /* Accessibility: respect prefers-reduced-motion */
        @media (prefers-reduced-motion: reduce) {
          .assedge-splash-overlay {
            animation: assedgeSplashFadeOut 0.25s ease-out 1.2s forwards !important;
          }
          .assedge-splash-frame {
            stroke-dashoffset: 0 !important;
            animation: none !important;
            opacity: 1 !important;
          }
          .assedge-splash-text,
          .assedge-splash-subtitle {
            opacity: 1 !important;
            transform: none !important;
            filter: none !important;
            animation: none !important;
          }
        }
      `}</style>

      {/* Main Branding Presentation */}
      <div className="relative flex flex-col items-center justify-center p-6 max-w-sm sm:max-w-md w-full">
        {/* SVG Container for the REFUMO Open-Square Frame */}
        <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
          <svg
            className="w-full h-full"
            viewBox="0 0 200 200"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              {/* Subtle warm glow filter */}
              <filter id="refumoGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#FF790F" floodOpacity="0.45" />
              </filter>
            </defs>

            {/*
              REFUMO Open-Square Frame:
              Starts at bottom edge (x=115, y=175),
              lines left to bottom-left corner (x=25, y=175),
              turns up to top-left corner (x=25, y=25),
              lines across to top-right corner (x=175, y=25),
              turns down along right side to x=175, y=105 (leaving bottom-right open).
              Path length is ~440.
            */}
            <path
              className="assedge-splash-frame"
              d="M 115 175 L 25 175 L 25 25 L 175 25 L 175 105"
              stroke="#FF790F"
              strokeWidth="9"
              strokeLinecap="square"
              strokeLinejoin="miter"
              filter="url(#refumoGlow)"
            />

            {/* Small subtle brand corner accents inside the open frame */}
            <g className="assedge-splash-frame" opacity="0.9">
              <rect x="25" y="25" width="4" height="4" fill="#FF790F" />
              <rect x="171" y="25" width="4" height="4" fill="#FF790F" />
              <rect x="25" y="171" width="4" height="4" fill="#FF790F" />
            </g>
          </svg>

          {/* Centered Monogram / Sub-mark inside the open frame */}
          <div className="absolute inset-0 flex flex-col items-center justify-center assedge-splash-text">
            <span className="text-3xl sm:text-4xl font-extrabold tracking-widest text-[#FF790F] opacity-90 select-none">
              RE
            </span>
            <span className="text-xs tracking-[0.3em] font-semibold text-slate-400 opacity-80 uppercase select-none -mt-1">
              FUMO
            </span>
          </div>
        </div>

        {/* ASSEDGE 3D Typography */}
        <div className="mt-7 text-center assedge-splash-text">
          <h1 className="assedge-3d-title text-3xl sm:text-4xl md:text-5xl select-none">
            ASSEDGE
          </h1>
        </div>

        {/* BY REFUMO Subtitle */}
        <div className="mt-3.5 text-center assedge-splash-subtitle">
          <p className="text-[11px] sm:text-xs font-semibold tracking-[0.38em] text-white/90 uppercase select-none">
            BY REFUMO
          </p>
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
