import React, { useEffect, useRef, useState, useCallback } from 'react';

interface LetterParticle {
  char: string;
  origX: number;
  origY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRotation: number;
  gravity: number;
  bounce: number;
  delay: number;
  color: string;
  fontSize: number;
  fontWeight: string;
  fontFamily: string;
  isGrounded: boolean;
  groundY: number;
}

export const SCREENSAVER_TRIGGER_EVENT = 'refumo_trigger_screensaver';
export const SCREENSAVER_CONFIG_KEY = 'refumo_screensaver_enabled_v1';
export const SCREENSAVER_TIMEOUT_KEY = 'refumo_screensaver_timeout_v1';

export const DEFAULT_IDLE_SECONDS = 60;

export function isScreensaverEnabled(): boolean {
  try {
    const val = localStorage.getItem(SCREENSAVER_CONFIG_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function getScreensaverTimeoutSeconds(): number {
  try {
    const val = localStorage.getItem(SCREENSAVER_TIMEOUT_KEY);
    const parsed = Number(val);
    return Number.isFinite(parsed) && parsed >= 10 ? parsed : DEFAULT_IDLE_SECONDS;
  } catch {
    return DEFAULT_IDLE_SECONDS;
  }
}

export const FallingLettersScreenSaver: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<LetterParticle[]>([]);
  const animFrameRef = useRef<number | null>(null);
  const phaseRef = useRef<'falling' | 'fixing'>('falling');
  const startTimeRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(Date.now());

  // Trigger screensaver
  const triggerScreensaver = useCallback(() => {
    if (isActive) return;
    phaseRef.current = 'falling';
    startTimeRef.current = Date.now();
    setIsActive(true);
  }, [isActive]);

  // Restore application ("fix it")
  const restoreApp = useCallback(() => {
    if (!isActive || phaseRef.current === 'fixing') return;
    phaseRef.current = 'fixing';
    startTimeRef.current = Date.now();
  }, [isActive]);

  // Idle timer listener
  useEffect(() => {
    const resetIdle = () => {
      lastActivityRef.current = Date.now();
      if (isActive) {
        restoreApp();
      }
    };

    const handleCustomTrigger = () => {
      triggerScreensaver();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Shortcut to trigger screensaver demo: Ctrl+Alt+S / Cmd+Alt+S
      if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        if (isActive) {
          restoreApp();
        } else {
          triggerScreensaver();
        }
        return;
      }

      resetIdle();
    };

    window.addEventListener(SCREENSAVER_TRIGGER_EVENT, handleCustomTrigger);
    window.addEventListener('mousemove', resetIdle, { passive: true });
    window.addEventListener('mousedown', resetIdle, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', resetIdle, { passive: true });
    window.addEventListener('scroll', resetIdle, { passive: true });
    window.addEventListener('wheel', resetIdle, { passive: true });

    // Check idle timer every 2 seconds
    const interval = setInterval(() => {
      if (isActive || !isScreensaverEnabled()) return;
      const timeoutMs = getScreensaverTimeoutSeconds() * 1000;
      if (Date.now() - lastActivityRef.current >= timeoutMs) {
        triggerScreensaver();
      }
    }, 2000);

    return () => {
      window.removeEventListener(SCREENSAVER_TRIGGER_EVENT, handleCustomTrigger);
      window.removeEventListener('mousemove', resetIdle);
      window.removeEventListener('mousedown', resetIdle);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', resetIdle);
      window.removeEventListener('scroll', resetIdle);
      window.removeEventListener('wheel', resetIdle);
      clearInterval(interval);
    };
  }, [isActive, triggerScreensaver, restoreApp]);

  // When screensaver activates: extract visible letters from viewport and run canvas animation
  useEffect(() => {
    if (!isActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    // Extract letters from visible elements
    const particles: LetterParticle[] = [];
    const maxParticles = 600;

    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let textNode: Text | null;

      while ((textNode = walker.nextNode() as Text | null) && particles.length < maxParticles) {
        const text = textNode.textContent;
        if (!text || !text.trim()) continue;

        const parent = textNode.parentElement;
        if (!parent) continue;

        // Skip screensaver overlay itself and code/svg/scripts
        if (parent.closest('#screensaver-overlay, script, style, svg, noscript')) continue;

        const pRect = parent.getBoundingClientRect();
        if (pRect.bottom < 0 || pRect.top > height || pRect.right < 0 || pRect.left > width) continue;
        if (pRect.width === 0 || pRect.height === 0) continue;

        const compStyle = window.getComputedStyle(parent);
        if (compStyle.visibility === 'hidden' || compStyle.display === 'none' || compStyle.opacity === '0') continue;

        const fontSize = parseFloat(compStyle.fontSize) || 14;
        const fontWeight = compStyle.fontWeight || '500';
        const fontFamily = compStyle.fontFamily || 'sans-serif';
        const color = compStyle.color || '#f1f5f9';

        const range = document.createRange();

        for (let i = 0; i < text.length && particles.length < maxParticles; i++) {
          const char = text[i];
          if (!char || char === ' ' || char === '\n' || char === '\t') continue;

          try {
            range.setStart(textNode, i);
            range.setEnd(textNode, i + 1);
            const rect = range.getBoundingClientRect();

            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.bottom < 0 || rect.top > height || rect.right < 0 || rect.left > width) continue;

            const charX = rect.left;
            const charY = rect.top + rect.height * 0.82; // Baseline alignment

            particles.push({
              char,
              origX: charX,
              origY: charY,
              x: charX,
              y: charY,
              vx: (Math.random() - 0.5) * 2.2,
              vy: Math.random() * 0.6,
              rotation: 0,
              vRotation: (Math.random() - 0.5) * 0.08,
              gravity: 0.16 + Math.random() * 0.14,
              bounce: 0.22 + Math.random() * 0.18,
              delay: Math.random() * 1200, // Staggered release
              color,
              fontSize,
              fontWeight,
              fontFamily,
              isGrounded: false,
              groundY: height - 18 - Math.random() * 50,
            });
          } catch {}
        }
      }
    } catch (err) {
      console.warn('Error sampling text nodes for screensaver:', err);
    }

    // Fallback if page had very few text particles
    if (particles.length < 20) {
      const fallbackChars = 'ASSEDGE REFUMO POSTGRESQL CRM ASSETS LENDING HIGH PRIORITY'.split('');
      for (let i = 0; i < 80; i++) {
        const char = fallbackChars[i % fallbackChars.length];
        const charX = 40 + Math.random() * (width - 80);
        const charY = 40 + Math.random() * (height * 0.5);
        particles.push({
          char,
          origX: charX,
          origY: charY,
          x: charX,
          y: charY,
          vx: (Math.random() - 0.5) * 2.5,
          vy: Math.random() * 1.2,
          rotation: 0,
          vRotation: (Math.random() - 0.5) * 0.1,
          gravity: 0.18 + Math.random() * 0.12,
          bounce: 0.25 + Math.random() * 0.2,
          delay: Math.random() * 1000,
          color: i % 4 === 0 ? '#FF790F' : i % 5 === 0 ? '#10B981' : '#E2E8F0',
          fontSize: 16 + Math.floor(Math.random() * 12),
          fontWeight: 'bold',
          fontFamily: 'sans-serif',
          isGrounded: false,
          groundY: height - 20 - Math.random() * 40,
        });
      }
    }

    // Sort particles in natural reading order (top-to-bottom, left-to-right) so they drop letter by letter
    particles.sort((a, b) => {
      const yDiff = a.origY - b.origY;
      if (Math.abs(yDiff) > 16) {
        return yDiff;
      }
      return a.origX - b.origX;
    });

    // Assign sequential letter-by-letter delay (distinct interval for each consecutive letter)
    const letterIntervalMs = Math.max(18, Math.min(32, Math.floor(6500 / Math.max(particles.length, 1))));
    particles.forEach((p, idx) => {
      p.delay = idx * letterIntervalMs;
    });

    particlesRef.current = particles;
    phaseRef.current = 'falling';
    startTimeRef.current = Date.now();

    let isRunning = true;

    const render = () => {
      if (!isRunning) return;

      const now = Date.now();
      const elapsed = now - startTimeRef.current;
      const phase = phaseRef.current;

      ctx.clearRect(0, 0, width, height);

      // Subtle dark atmospheric background
      ctx.fillStyle = 'rgba(10, 14, 23, 0.88)';
      ctx.fillRect(0, 0, width, height);

      let allFixed = true;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (phase === 'falling') {
          // Check if particle's staggered fall delay has passed
          if (elapsed >= p.delay) {
            p.vy += p.gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.rotation += p.vRotation;

            // Bounce on bottom ground
            if (p.y >= p.groundY) {
              p.y = p.groundY;
              p.vy = -p.vy * p.bounce;
              p.vx *= 0.82;
              p.vRotation *= 0.75;

              if (Math.abs(p.vy) < 0.35) {
                p.vy = 0;
                p.isGrounded = true;
              }
            }

            // Left/right wall bounce
            if (p.x < 10) {
              p.x = 10;
              p.vx = Math.abs(p.vx) * 0.6;
            } else if (p.x > width - 15) {
              p.x = width - 15;
              p.vx = -Math.abs(p.vx) * 0.6;
            }
          } else {
            // Before this letter's turn to drop:
            const timeUntilDrop = p.delay - elapsed;
            if (timeUntilDrop < 80) {
              // Quick tactile wobble right before detaching
              const wobble = Math.sin((80 - timeUntilDrop) * 0.28) * 1.4;
              p.x = p.origX + wobble;
              p.y = p.origY + Math.abs(wobble) * 0.5;
              p.rotation = wobble * 0.04;
            } else {
              // Pinned cleanly in its original text position
              p.x = p.origX;
              p.y = p.origY;
              p.rotation = 0;
            }
          }
        } else if (phase === 'fixing') {
          // Smooth spring physics pulling each letter back into place
          const spring = 0.16;
          const dx = p.origX - p.x;
          const dy = p.origY - p.y;
          const dRot = 0 - p.rotation;

          p.x += dx * spring;
          p.y += dy * spring;
          p.rotation += dRot * spring;

          if (Math.hypot(dx, dy) > 1.2 || Math.abs(dRot) > 0.02) {
            allFixed = false;
          }
        }

        // Render letter
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.rotation !== 0) {
          ctx.rotate(p.rotation);
        }
        ctx.font = `${p.fontWeight} ${p.fontSize}px ${p.fontFamily}`;
        ctx.fillStyle = p.color;
        ctx.fillText(p.char, 0, 0);
        ctx.restore();
      }

      // If returning and all letters have re-assembled into position, close screensaver
      if (phase === 'fixing' && (allFixed || elapsed > 700)) {
        setIsActive(false);
        return;
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      isRunning = false;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div
      id="screensaver-overlay"
      onClick={restoreApp}
      className="fixed inset-0 z-50 cursor-pointer select-none transition-opacity duration-300"
      style={{ touchAction: 'none' }}
      title="Move mouse, touch, or press any key to restore"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Subtle indicator banner at bottom */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400 backdrop-blur-md pointer-events-none animate-pulse">
        Move mouse or touch screen to restore
      </div>
    </div>
  );
};
