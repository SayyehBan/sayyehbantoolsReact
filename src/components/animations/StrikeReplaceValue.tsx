import React, { useEffect, useRef, useState } from 'react';
import { ensureSayyehBanAnimations } from './styles';

export interface StrikeReplaceValueProps {
  value: React.ReactNode;
  /** Optional explicit previous value; if omitted, automatically detects string/number changes */
  previousValue?: React.ReactNode;
  /** Duration in ms to show the strikethrough old value beside the new value (default: 2600) */
  displayDurationMs?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Animated Edit transition:
 * Strikes through the old value in red/orange and smoothly pops in the new value.
 */
export const StrikeReplaceValue: React.FC<StrikeReplaceValueProps> = ({
  value,
  previousValue,
  displayDurationMs = 2600,
  className = '',
  style,
}) => {
  const prevRef = useRef<React.ReactNode>(value);
  const [oldVal, setOldVal] = useState<React.ReactNode | null>(previousValue ?? null);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  useEffect(() => {
    if (previousValue !== undefined && previousValue !== null && previousValue !== value) {
      setOldVal(previousValue);
      setAnimKey((k) => k + 1);
      const timer = setTimeout(() => setOldVal(null), displayDurationMs);
      return () => clearTimeout(timer);
    }
    if (prevRef.current !== value) {
      const old = prevRef.current;
      prevRef.current = value;
      if (old !== undefined && old !== null && old !== '') {
        setOldVal(old);
        setAnimKey((k) => k + 1);
        const timer = setTimeout(() => setOldVal(null), displayDurationMs);
        return () => clearTimeout(timer);
      }
    }
    return undefined;
  }, [value, previousValue, displayDurationMs]);

  if (oldVal === null || oldVal === undefined || oldVal === value) {
    return (
      <span className={className} style={style}>
        {value}
      </span>
    );
  }

  return (
    <span key={animKey} className={`sb-strike-replace ${className}`.trim()} style={style}>
      <span className="sb-strike-old">{oldVal}</span>
      <span className="sb-strike-new">{value}</span>
    </span>
  );
};

export default StrikeReplaceValue;
