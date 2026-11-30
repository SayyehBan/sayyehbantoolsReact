import React, { useEffect, useMemo } from 'react';
import { ensureSayyehBanAnimations } from './styles';

export interface PaperShredderProps {
  children: React.ReactNode;
  /** When true, runs the paper shredder animation and calls onComplete */
  shredding: boolean;
  /** Callback fired after the shredder animation finishes */
  onComplete?: () => void;
  /** Number of vertical shredded strips (default: 14) */
  stripCount?: number;
  /** Animation duration in ms (default: 760) */
  durationMs?: number;
  /** Optional preview label inside the shredder */
  label?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Paper Shredder delete effect ("مثل کاغذ خورد کن حذف بشه"):
 * Splits the element into falling, rotating paper strips under a metallic shredder slot,
 * then collapses smoothly.
 */
export const PaperShredder: React.FC<PaperShredderProps> = ({
  children,
  shredding,
  onComplete,
  stripCount = 14,
  durationMs = 760,
  label,
  className = '',
  style,
}) => {
  useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  useEffect(() => {
    if (!shredding || !onComplete) return;
    const timer = setTimeout(onComplete, durationMs);
    return () => clearTimeout(timer);
  }, [shredding, onComplete, durationMs]);

  const strips = useMemo(
    () =>
      Array.from({ length: stripCount }, (_, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        const tilt = dir * (4 + ((idx * 3) % 10));
        const rot = dir * (10 + ((idx * 7) % 18));
        const drift = dir * (3 + ((idx * 5) % 12));
        const jitter = -dir * (1 + (idx % 4));
        const delay = (idx % 5) * 28;
        return { idx, tilt, rot, drift, jitter, delay };
      }),
    [stripCount]
  );

  if (!shredding) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  return (
    <div
      className={`sb-shredder-container ${className}`.trim()}
      style={style}
      aria-live="polite"
    >
      <div className="sb-shredder-slot" />
      {label && (
        <div
          style={{
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#ef4444',
            padding: '2px 8px',
            opacity: 0.85,
            textAlign: 'center',
          }}
        >
          {label}
        </div>
      )}
      <div
        className="sb-shredder-strips"
        style={{ gridTemplateColumns: `repeat(${stripCount}, 1fr)` }}
      >
        {strips.map((s) => (
          <div
            key={s.idx}
            className="sb-shredder-strip"
            style={
              {
                animationDelay: `${s.delay}ms`,
                '--sb-tilt': `${s.tilt}deg`,
                '--sb-rot': `${s.rot}deg`,
                '--sb-drift': `${s.drift}px`,
                '--sb-jitter': `${s.jitter}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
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
 * - Full-width Paper Shredder animation when `shredding` is true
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
            {null}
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

export default PaperShredder;
