import React, { useEffect, useId, useRef, useState } from 'react';
import type { CalendarOccasionMood } from '../dateTime/calendarApi';

export interface CalendarOccasionEffectsProps {
  /** 0 = Normal (none), 1 = Celebration (fireworks & joyful colors), 2 = Mourning (black ribbon) */
  occasionMood?: CalendarOccasionMood | number | null;
  /** Enable/disable visual overlay (default: true) */
  enabled?: boolean;
  /** Direction for corner ribbon placement */
  dir?: 'rtl' | 'ltr';
  /** Optional accessible label */
  title?: string;
}

interface FireworkParticle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
}

const CELEBRATION_COLORS = [
  '#FFD166',
  '#FF6B6B',
  '#4ECDC4',
  '#A78BFA',
  '#34D399',
  '#F472B6',
  '#60A5FA',
];

let activeEffectsOwnerId: string | null = null;

/**
 * Non-blocking site-wide occasion overlay:
 * - 0 (Normal): nothing rendered
 * - 1 (Celebration): subtle fireworks & joyful festive sparkles without blocking view/clicks
 * - 2 (Mourning): sleek corner black ribbon with subtle shimmer
 */
export const CalendarOccasionEffects: React.FC<CalendarOccasionEffectsProps> = ({
  occasionMood = 0,
  enabled = true,
  dir = 'rtl',
  title,
}) => {
  const instanceId = useId();
  const [isOwner, setIsOwner] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const mood = Number(occasionMood) === 1 ? 1 : Number(occasionMood) === 2 ? 2 : 0;
  const active = enabled && mood !== 0;

  useEffect(() => {
    if (!active) {
      if (activeEffectsOwnerId === instanceId) {
        activeEffectsOwnerId = null;
      }
      setIsOwner(false);
      return;
    }

    if (!activeEffectsOwnerId || activeEffectsOwnerId === instanceId) {
      activeEffectsOwnerId = instanceId;
      setIsOwner(true);
    } else {
      setIsOwner(false);
    }

    return () => {
      if (activeEffectsOwnerId === instanceId) {
        activeEffectsOwnerId = null;
      }
    };
  }, [active, instanceId]);

  useEffect(() => {
    if (!isOwner || mood !== 1) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let particles: FireworkParticle[] = [];
    let lastBurst = 0;

    const BANNER_HEIGHT = 150;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(BANNER_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnBurst = () => {
      const w = window.innerWidth;
      // Confine bursts to the top header/banner strip so fireworks match the header celebration style
      const cx = w * (0.06 + Math.random() * 0.88);
      const cy = 18 + Math.random() * (BANNER_HEIGHT * 0.56);
      const baseColor =
        CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)];
      const count = 34 + Math.floor(Math.random() * 20);

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.24;
        const speed = 1.4 + Math.random() * 3.1;
        const color =
          Math.random() > 0.35
            ? baseColor
            : CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)];
        particles.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.96,
          decay: 0.007 + Math.random() * 0.007,
          color,
          size: 2.2 + Math.random() * 2.6,
        });
      }
    };

    resize();
    window.addEventListener('resize', resize);
    spawnBurst();
    spawnBurst();

    const tick = (now: number) => {
      ctx.clearRect(0, 0, window.innerWidth, BANNER_HEIGHT);

      if (now - lastBurst > 750 && particles.length < 260) {
        spawnBurst();
        if (Math.random() > 0.45) {
          spawnBurst();
        }
        lastBurst = now;
      }

      const next: FireworkParticle[] = [];
      for (const p of particles) {
        p.prevX = p.x;
        p.prevY = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.048;
        p.vx *= 0.985;
        p.alpha -= p.decay;
        if (p.alpha <= 0.02 || p.y > BANNER_HEIGHT + 16) continue;

        const drawAlpha = Math.min(p.alpha, 0.92);
        ctx.save();
        ctx.globalAlpha = drawAlpha;
        ctx.strokeStyle = p.color;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = Math.max(1.2, p.size * 0.75);
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        next.push(p);
      }
      particles = next;
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [isOwner, mood]);

  if (!active || !isOwner) return null;

  if (mood === 1) {
    return (
      <div
        aria-hidden="true"
        title={title}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 150,
          pointerEvents: 'none',
          zIndex: 1350,
          overflow: 'hidden',
        }}
      >
        {/* Subtle joyful top ambient glow */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 110,
            background:
              'linear-gradient(180deg, rgba(255,209,102,0.12) 0%, rgba(78,205,196,0.06) 45%, rgba(0,0,0,0) 100%)',
          }}
        />
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            pointerEvents: 'none',
          }}
        />
      </div>
    );
  }

  // mood === 2: Mourning black corner ribbon
  const isLeftCorner = dir === 'rtl';

  return (
    <div
      aria-hidden="true"
      title={title}
      style={{
        position: 'fixed',
        top: 0,
        ...(isLeftCorner ? { left: 0 } : { right: 0 }),
        width: 110,
        height: 110,
        pointerEvents: 'none',
        zIndex: 1350,
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes sbMourningRibbonPulse {
          0%, 100% { opacity: 0.88; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.45)); }
          50% { opacity: 1; filter: drop-shadow(0 3px 10px rgba(0,0,0,0.65)); }
        }
      `}</style>
      <div
        style={{
          position: 'absolute',
          top: 18,
          ...(isLeftCorner ? { left: -34 } : { right: -34 }),
          width: 140,
          height: 24,
          background:
            'linear-gradient(135deg, #0b0b0d 0%, #1f2026 50%, #070709 100%)',
          borderTop: '1px solid rgba(255,255,255,0.16)',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          transform: isLeftCorner ? 'rotate(-45deg)' : 'rotate(45deg)',
          animation: 'sbMourningRibbonPulse 4s ease-in-out infinite',
        }}
      />
    </div>
  );
};

export default CalendarOccasionEffects;
