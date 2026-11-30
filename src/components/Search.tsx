import React, { useState } from 'react';
import { ensureSayyehBanAnimations } from './animations/styles';

export interface SearchProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  dir?: 'rtl' | 'ltr';
  alwaysExpanded?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Upgraded expandable animated Search component (backwards-compatible with v5 Search export).
 */
export const Search: React.FC<SearchProps> = ({
  value,
  defaultValue = '',
  onChange,
  placeholder = 'جستجو...',
  dir = 'rtl',
  alwaysExpanded = false,
  className = '',
  style,
}) => {
  const [isOpen, setIsOpen] = useState(alwaysExpanded);
  const [internalVal, setInternalVal] = useState(defaultValue);

  React.useEffect(() => {
    ensureSayyehBanAnimations();
  }, []);

  const currentValue = value !== undefined ? value : internalVal;
  const expanded = alwaysExpanded || isOpen || currentValue.length > 0;

  return (
    <div
      className={className}
      dir={dir}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        borderRadius: 10,
        border: '1px solid rgba(111, 66, 193, 0.55)',
        overflow: 'hidden',
        transition: 'width 0.3s ease, box-shadow 0.25s ease',
        width: expanded ? 260 : 42,
        height: 40,
        background: 'rgba(111, 66, 193, 0.06)',
        ...style,
      }}
    >
      <button
        type="button"
        aria-label="Search"
        onClick={() => setIsOpen((v) => !v)}
        style={{
          width: 40,
          height: '100%',
          flexShrink: 0,
          border: 'none',
          background: '#6f42c1',
          color: '#fff',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      </button>
      <input
        dir={dir}
        type="text"
        value={currentValue}
        placeholder={placeholder}
        aria-label={placeholder}
        onFocus={() => setIsOpen(true)}
        onChange={(e) => {
          if (value === undefined) setInternalVal(e.target.value);
          onChange?.(e.target.value);
        }}
        style={{
          flex: 1,
          minWidth: 0,
          border: 'none',
          outline: 'none',
          background: 'transparent',
          color: 'inherit',
          padding: expanded ? '0 10px' : '0',
          opacity: expanded ? 1 : 0,
          transition: 'opacity 0.25s ease',
          fontSize: '0.88rem',
        }}
      />
    </div>
  );
};

export default Search;
