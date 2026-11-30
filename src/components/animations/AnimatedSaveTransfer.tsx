import React, { useEffect, useState } from 'react';
import { ensureSayyehBanAnimations } from './styles';

export interface AnimatedSaveTransferProps {
  children: React.ReactNode;
  /** Increment or set truthy when saving to trigger the gather + fly-to-table pill */
  saveTrigger?: number | boolean;
  /** Label shown inside the flying badge as data moves into the table */
  transferLabel?: string;
  durationMs?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Wraps a form container: when `saveTrigger` fires, the boxes gather inward
 * and launch a glowing transfer pill toward the table.
 */
export const AnimatedSaveTransfer: React.FC<AnimatedSaveTransferProps> = ({
  children,
  saveTrigger = 0,
  transferLabel = 'در حال انتقال به جدول...',
  durationMs = 680,
  className = '',
  style,
}) => {
  const [active, setActive] = useState(false);

  useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  useEffect(() => {
    if (!saveTrigger) return;
    setActive(true);
    const timer = setTimeout(() => setActive(false), durationMs);
    return () => clearTimeout(timer);
  }, [saveTrigger, durationMs]);

  return (
    <div
      className={`${active ? 'sb-save-gather' : ''} ${className}`.trim()}
      style={{ position: 'relative', ...style }}
    >
      {children}
      {active && (
        <div
          style={{
            position: 'absolute',
            insetInlineEnd: 16,
            bottom: -14,
            zIndex: 10,
            pointerEvents: 'none',
          }}
        >
          <span className="sb-save-fly-pill">
            <span aria-hidden="true">✦</span>
            <span>{transferLabel}</span>
          </span>
        </div>
      )}
    </div>
  );
};

export default AnimatedSaveTransfer;
