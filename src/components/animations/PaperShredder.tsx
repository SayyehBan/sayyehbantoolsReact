import React, { useEffect, useRef } from 'react';
import { ensureSayyehBanAnimations } from './styles';

export interface PaperShredderProps {
  children: React.ReactNode;
  /** When true, runs the Telegram-style dust disintegration animation and calls onComplete */
  shredding: boolean;
  /** Callback fired after the disintegration animation finishes */
  onComplete?: () => void;
  /** Particle density (default: 420) */
  stripCount?: number;
  /** Animation duration in ms (default: 880) */
  durationMs?: number;
  /** Optional label shown briefly while disintegrating */
  label?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const DUST_PALETTE = [
  'rgba(226, 232, 240, 0.95)',
  'rgba(147, 197, 253, 0.92)',
  'rgba(96, 165, 250, 0.88)',
  'rgba(251, 191, 36, 0.86)',
  'rgba(245, 158, 11, 0.82)',
  'rgba(248, 113, 113, 0.78)',
  'rgba(255, 255, 255, 0.9)',
];

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  delayRatio: number;
  alpha: number;
  wobbleAmp: number;
  wobbleFreq: number;
}

/**
 * Telegram-style Dust / Wind Disintegration delete effect ("مثل ویژگی تلگرام رکورد پودر و با باد محو بشه").
 * Kept exported as PaperShredder & DustDisintegration for 100% backward compatibility.
 */
export const PaperShredder: React.FC<PaperShredderProps> = ({
  children,
  shredding,
  onComplete,
  stripCount = 420,
  durationMs = 880,
  label,
  className = '',
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  useEffect(() => {
    if (!shredding || !onComplete) return;
    const timer = setTimeout(onComplete, durationMs);
    return () => clearTimeout(timer);
  }, [shredding, onComplete, durationMs]);

  useEffect(() => {
    if (!shredding) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = Math.max(240, container.clientWidth || 520);
    const height = Math.max(54, container.clientHeight || 64);
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isRtl =
      typeof document !== 'undefined' &&
      (document.documentElement.dir === 'rtl' || document.body.dir === 'rtl');
    const windSign = isRtl ? -1 : 1;

    const particleCount = Math.max(220, Math.min(800, stripCount < 60 ? stripCount * 30 : stripCount));
    const particles: DustParticle[] = Array.from({ length: particleCount }, (_, idx) => {
      const rx = ((idx * 9301 + 49297) % 233280) / 233280;
      const ry = ((idx * 49297 + 9301) % 233280) / 233280;
      const x = rx * width;
      const y = (0.1 + ry * 0.8) * height;
      const waveRatio = isRtl ? 1 - rx : rx;
      return {
        x,
        y,
        vx: windSign * (0.9 + Math.random() * 2.4),
        vy: -0.75 - Math.random() * 1.4,
        size: 1.1 + Math.random() * 2.2,
        color: DUST_PALETTE[idx % DUST_PALETTE.length],
        delayRatio: waveRatio * 0.36,
        alpha: 0.75 + Math.random() * 0.25,
        wobbleAmp: 0.4 + Math.random() * 1.2,
        wobbleFreq: 0.08 + Math.random() * 0.14,
      };
    });

    let rafId = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const progress = Math.min(1, elapsed / durationMs);
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (progress < p.delayRatio) {
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
          continue;
        }
        const localT = Math.min(1, (progress - p.delayRatio) / (1 - p.delayRatio));
        p.x += p.vx * (1 + localT * 1.6);
        p.y += p.vy + Math.sin(elapsed * p.wobbleFreq) * p.wobbleAmp;
        const fade = Math.max(0, (1 - localT * localT) * p.alpha);
        if (fade <= 0.02) continue;

        ctx.globalAlpha = fade;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - localT * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shredding, stripCount, durationMs]);

  if (!shredding) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`sb-dust-container ${className}`.trim()}
      style={style}
      aria-live="polite"
    >
      <div className="sb-dust-content-fade">
        {label ? (
          <div
            style={{
              fontSize: '0.78rem',
              fontWeight: 600,
              color: '#93c5fd',
              padding: '10px 12px',
              textAlign: 'center',
            }}
          >
            {label}
          </div>
        ) : (
          children
        )}
      </div>
      <canvas ref={canvasRef} className="sb-dust-canvas" />
    </div>
  );
};

export interface PaperShredderTableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  shredding?: boolean;
  isEditing?: boolean;
  isNew?: boolean;
  colSpan?: number;
  shredLabel?: React.ReactNode;
  onShredComplete?: () => void;
}

/**
 * Table-safe `<tr>` wrapper supporting:
 * - Lift-up highlight when `isEditing` is true
 * - Fly-in landing flash when `isNew` is true
 * - Full-width Telegram dust disintegration animation when `shredding` is true
 */
export const PaperShredderTableRow: React.FC<PaperShredderTableRowProps> = ({
  children,
  shredding = false,
  isEditing = false,
  isNew = false,
  colSpan = 10,
  shredLabel,
  onShredComplete,
  className = '',
  ...rest
}) => {
  useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  if (shredding) {
    return (
      <tr className={className} {...rest}>
        <td colSpan={colSpan} style={{ padding: 0, border: 'none' }}>
          <PaperShredder shredding onComplete={onShredComplete} label={shredLabel}>
            {children}
          </PaperShredder>
        </td>
      </tr>
    );
  }

  const stateClass = isEditing ? 'sb-row-lift' : isNew ? 'sb-row-land' : '';

  return (
    <tr className={`${stateClass} ${className}`.trim()} {...rest}>
      {children}
    </tr>
  );
};

export const DustDisintegration = PaperShredder;
export const DustDisintegrationTableRow = PaperShredderTableRow;

export default PaperShredder;
