import React, { useEffect, useId, useRef, useState } from 'react';
import type { CalendarOccasionMood } from '../dateTime/calendarApi';
import { useCalendarDayBanner } from '../hooks/useCalendarDayBanner';

export interface CalendarOccasionEffectsProps {
  /** 0 = Normal (none), 1 = Celebration (fireworks), 2 = Mourning (black ribbon), 3 = Both Celebration & Mourning */
  occasionMood?: CalendarOccasionMood | number | null;
  /** Explicitly show fireworks celebration overlay (combinable with hasMourning) */
  hasCelebration?: boolean;
  /** Explicitly show black mourning corner ribbon (combinable with hasCelebration) */
  hasMourning?: boolean;
  /** Optional API_Calendar base URL when mounted standalone without CalendarDayBanner */
  apiUrl?: string;
  /** Language code when apiUrl is provided (default: fa) */
  languageCode?: string;
  /** Optional country ID when apiUrl is provided */
  countryNameId?: number;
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
 * - 3 (Celebration & Mourning): BOTH fireworks AND black corner ribbon simultaneously
 */
export const CalendarOccasionEffects: React.FC<CalendarOccasionEffectsProps> = ({
  occasionMood,
  hasCelebration,
  hasMourning,
  apiUrl,
  languageCode = 'fa',
  countryNameId,
  enabled = true,
  dir = 'rtl',
  title,
}) => {
  const instanceId = useId();
  const [isOwner, setIsOwner] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const shouldFetchRemote =
    Boolean(apiUrl && apiUrl.trim()) &&
    occasionMood === undefined &&
    hasCelebration === undefined &&
    hasMourning === undefined;

  const { data: remoteData } = useCalendarDayBanner(
    shouldFetchRemote ? apiUrl! : '',
    languageCode,
    { countryNameId }
  );

  const resolvedMoodNum = Number(
    occasionMood !== undefined && occasionMood !== null
      ? occasionMood
      : (remoteData?.occasionMood ?? 0)
  );

  const showFireworks =
    enabled &&
    (Boolean(hasCelebration) ||
      Boolean(remoteData?.hasCelebration && occasionMood === undefined) ||
      resolvedMoodNum === 1 ||
      resolvedMoodNum === 3);

  const showMourning =
    enabled &&
    (Boolean(hasMourning) ||
      Boolean(remoteData?.hasMourning && occasionMood === undefined) ||
      resolvedMoodNum === 2 ||
      resolvedMoodNum === 3);

  const active = showFireworks || showMourning;
  const resolvedTitle = title ?? (remoteData?.occasionMoodTitle || undefined);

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
    if (!isOwner || !showFireworks) return;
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
  }, [isOwner, showFireworks]);

  if (!active || !isOwner) return null;

  const isLeftCorner = dir === 'rtl';

  return (
    <>
      {showFireworks && (
        <div
          aria-hidden="true"
          title={resolvedTitle}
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
      )}

      {showMourning && (
        <div
          aria-hidden="true"
          title={resolvedTitle}
          style={{
            position: 'fixed',
            top: 0,
            ...(isLeftCorner ? { left: 0 } : { right: 0 }),
            width: 110,
            height: 110,
            pointerEvents: 'none',
            zIndex: 1351,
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
      )}
    </>
  );
};

export default CalendarOccasionEffects;
