import React, { useRef, useEffect } from 'react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onEscape: () => void;
  itemCount: number;
  isLoading?: boolean;
}

export function SearchBar({ value, onChange, onEscape, itemCount, isLoading }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-focus when component mounts
    const timeout = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timeout);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (value) {
        onChange('');
      } else {
        onEscape();
      }
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  return (
    <div className="search-bar-wrapper">
      <div className="search-bar">
        <div className="search-icon">
          {isLoading ? (
            <svg className="spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12a9 9 0 11-6.219-8.56"/>
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.35-4.35"/>
            </svg>
          )}
        </div>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search clipboard history..."
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="search-input"
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
        />
        <div className="search-meta">
          {value && (
            <button className="search-clear" onClick={handleClear} title="Clear search (Esc)">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M18 6 6 18M6 6l12 12"/>
              </svg>
            </button>
          )}
          <span className="search-count">{itemCount}</span>
        </div>
      </div>
      <style>{`
        .search-bar-wrapper {
          padding: 10px 12px 8px;
          border-bottom: 1px solid var(--border-subtle);
          background: var(--bg-base);
        }

        .search-bar {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--bg-surface-elevated);
          border: 1px solid var(--border-default);
          border-radius: var(--radius-md);
          padding: 7px 10px;
          transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
        }

        .search-bar:focus-within {
          border-color: var(--accent-primary);
          box-shadow: 0 0 0 3px rgba(90, 158, 143, 0.12);
        }

        .search-icon {
          color: var(--text-muted);
          display: flex;
          align-items: center;
          flex-shrink: 0;
        }

        .search-input {
          flex: 1;
          background: none;
          border: none;
          color: var(--text-primary);
          font-size: 13px;
          padding: 0;
          outline: none;
          box-shadow: none;
          min-width: 0;
        }

        .search-input::placeholder {
          color: var(--text-muted);
        }

        .search-meta {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }

        .search-clear {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          color: var(--text-muted);
          background: var(--bg-surface-hover);
          transition: all var(--transition-fast);
        }

        .search-clear:hover {
          color: var(--text-primary);
          background: var(--bg-surface-active);
        }

        .search-count {
          font-size: 11px;
          color: var(--text-muted);
          font-variant-numeric: tabular-nums;
          min-width: 16px;
          text-align: right;
        }

        .spin {
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
