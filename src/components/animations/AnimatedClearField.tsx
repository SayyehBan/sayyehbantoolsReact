import React, { useEffect, useState } from 'react';
import { ensureSayyehBanAnimations } from './styles';

export interface AnimatedClearFieldProps {
  children: React.ReactNode;
  /** Incrementing counter or boolean to trigger the animated clear sweep */
  clearTrigger?: number | boolean;
  /** Duration of the sweep animation in ms (default: 520) */
  durationMs?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Wraps any input/form field and plays a luminous sweep & dissolve animation
 * whenever `clearTrigger` is triggered (e.g. clicking "New" / جدید).
 */
export const AnimatedClearField: React.FC<AnimatedClearFieldProps> = ({
  children,
  clearTrigger = 0,
  durationMs = 520,
  className = '',
  style,
}) => {
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  useEffect(() => {
    if (!clearTrigger) return;
    setClearing(true);
    const timer = setTimeout(() => setClearing(false), durationMs);
    return () => clearTimeout(timer);
  }, [clearTrigger, durationMs]);

  return (
    <div
      className={`sb-clear-field-wrap ${clearing ? 'sb-clearing' : ''} ${className}`.trim()}
      style={style}
    >
      {clearing && <span className="sb-clear-sweep" aria-hidden="true" />}
      {children}
    </div>
  );
};

export default AnimatedClearField;
