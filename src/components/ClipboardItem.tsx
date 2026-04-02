import React, { useState } from 'react';
import { ClipboardItem as ClipboardItemType } from '../types';
import {
  formatTimeAgo,
  truncateContent,
  truncateLines,
  getTypeLabel,
  getTypeBadgeClass,
} from '../utils/contentDetection';

interface ClipboardItemProps {
  item: ClipboardItemType;
  index: number;
  isSelected: boolean;
  isCopied: boolean;
  searchQuery: string;
  onCopy: (id: number) => void;
  onDelete: (id: number) => void;
  onPin: (id: number, pinned: boolean) => void;
  onContextMenu: (e: React.MouseEvent, item: ClipboardItemType) => void;
  onClick: () => void;
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <span>{text}</span>;

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return (
    <span>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} style={{
            background: 'rgba(196, 149, 106, 0.3)',
            color: '#d4b87a',
            borderRadius: '2px',
            padding: '0 1px',
          }}>{part}</mark>
        ) : part
      )}
    </span>
  );
}

export function ClipboardItemCard({
  item,
  index,
  isSelected,
  isCopied,
  searchQuery,
  onCopy,
  onDelete,
  onPin,
  onContextMenu,
  onClick,
}: ClipboardItemProps) {
  const [showFull] = useState(false);
  const [viewingFull, setViewingFull] = useState(false);

  const isCode = item.content_type === 'code' || item.content_type === 'json';
  const displayContent = isCode
    ? truncateLines(item.content, showFull ? 20 : 3)
    : truncateContent(item.content, showFull ? 500 : 120);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      onCopy(item.id);
      e.preventDefault();
    }
  };

  return (
    <div
      className={`clip-item ${isSelected ? 'selected' : ''} ${item.is_pinned ? 'pinned' : ''} ${isCopied ? 'copied' : ''}`}
      onClick={onClick}
      onDoubleClick={() => onCopy(item.id)}
      onContextMenu={(e) => onContextMenu(e, item)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="listitem"
      aria-selected={isSelected}
    >
      {/* Left: index or pin indicator */}
      <div className="clip-index">
        {item.is_pinned ? (
          <span className="pin-dot" title="Pinned">●</span>
        ) : (
          <span className="index-num">{index + 1}</span>
        )}
      </div>

      {/* Main content */}
      <div className="clip-body">
        <div className="clip-header">
          <div className="clip-badges">
            <span className={`badge ${getTypeBadgeClass(item.content_type)}`}>
              {getTypeLabel(item.content_type)}
              {item.language && ` · ${item.language}`}
            </span>
            {item.domain && (
              <span className="clip-domain">{item.domain}</span>
            )}
          </div>
          <div className="clip-meta-right">
            {item.use_count > 1 && (
              <span className="use-count" title={`Used ${item.use_count} times`}>
                ×{item.use_count}
              </span>
            )}
            <span className="clip-time">{formatTimeAgo(item.last_used_at)}</span>
          </div>
        </div>

        <div className={`clip-content ${isCode ? 'code-content' : ''}`}>
          {isSelected && isCode ? (
            <pre className="clip-pre">
              <HighlightedText text={displayContent} query={searchQuery} />
            </pre>
          ) : (
            <HighlightedText text={displayContent} query={searchQuery} />
          )}
        </div>

        {isSelected && (
          <div className="clip-actions">
            <button
              className="action-btn primary"
              onClick={(e) => { e.stopPropagation(); onCopy(item.id); }}
              title="Copy to clipboard (Enter)"
            >
              {isCopied ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                  </svg>
                  Copy
                </>
              )}
            </button>

            <button
              className={`action-btn ${item.is_pinned ? 'active' : ''}`}
              onClick={(e) => { e.stopPropagation(); onPin(item.id, !item.is_pinned); }}
              title={item.is_pinned ? 'Unpin (Ctrl+P)' : 'Pin (Ctrl+P)'}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill={item.is_pinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                <line x1="12" x2="12" y1="17" y2="22"/>
                <path d="M5 17H19V15L17 13V8L18 7V5H6V7L7 8V13L5 15V17Z"/>
              </svg>
              {item.is_pinned ? 'Unpin' : 'Pin'}
            </button>

            <button
              className="action-btn danger"
              onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
              title="Delete (Ctrl+D)"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="m19 6-.867 12.142A2 2 0 0 1 16.138 20H7.862a2 2 0 0 1-1.995-1.858L5 6"/>
                <path d="M10 11v6M14 11v6"/>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
              Delete
            </button>

            <button
              className="action-btn"
              onClick={(e) => { e.stopPropagation(); setViewingFull(true); }}
              title="View full content"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              View
            </button>
          </div>
        )}
      </div>

      {viewingFull && (
        <div className="full-view-overlay" onClick={(e) => { e.stopPropagation(); setViewingFull(false); }}>
          <div className="full-view-box" onClick={e => e.stopPropagation()}>
            <div className="full-view-header">
              <span className={`badge ${getTypeBadgeClass(item.content_type)}`}>
                {getTypeLabel(item.content_type)}
                {item.language && ` · ${item.language}`}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="fv-btn"
                  onClick={(e) => { e.stopPropagation(); onCopy(item.id); setViewingFull(false); }}
                >
                  Copy
                </button>
                <button
                  className="fv-btn fv-close"
                  onClick={(e) => { e.stopPropagation(); setViewingFull(false); }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M18 6 6 18M6 6l12 12"/>
                  </svg>
                </button>
              </div>
            </div>
            <pre className="full-view-content">{item.raw_content}</pre>
          </div>
        </div>
      )}

      <style>{`
        .clip-item {
          display: flex;
          gap: 10px;
          padding: 10px 12px;
          border-bottom: 1px solid var(--border-subtle);
          cursor: pointer;
          transition: background var(--transition-fast);
          outline: none;
        }

        .clip-item:hover {
          background: var(--bg-surface-hover);
        }

        .clip-item.selected {
          background: var(--bg-surface-active);
          border-left: 2px solid var(--accent-primary);
          padding-left: 10px;
        }

        .clip-item.pinned .clip-index {
          color: var(--accent-secondary);
        }

        .clip-item.copied {
          background: rgba(107, 201, 138, 0.08);
        }

        .clip-index {
          width: 18px;
          flex-shrink: 0;
          display: flex;
          align-items: flex-start;
          padding-top: 2px;
        }

        .index-num {
          font-size: 11px;
          color: var(--text-muted);
          font-variant-numeric: tabular-nums;
        }

        .pin-dot {
          font-size: 8px;
          color: var(--accent-secondary);
        }

        .clip-body {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .clip-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .clip-badges {
          display: flex;
          align-items: center;
          gap: 5px;
          min-width: 0;
        }

        .clip-domain {
          font-size: 11px;
          color: var(--text-muted);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 100px;
        }

        .clip-meta-right {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }

        .use-count {
          font-size: 11px;
          color: var(--accent-secondary);
          font-variant-numeric: tabular-nums;
        }

        .clip-time {
          font-size: 11px;
          color: var(--text-muted);
          white-space: nowrap;
        }

        .clip-content {
          font-size: 13px;
          color: var(--text-secondary);
          line-height: 1.5;
          overflow: hidden;
          word-break: break-all;
        }

        .code-content {
          font-family: var(--font-mono);
          font-size: 12px;
          color: var(--text-primary);
        }

        .clip-pre {
          font-family: var(--font-mono);
          font-size: 12px;
          white-space: pre-wrap;
          word-break: break-all;
          margin: 0;
          color: var(--text-primary);
        }

        .clip-actions {
          display: flex;
          gap: 6px;
          margin-top: 4px;
        }

        .action-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: var(--radius-sm);
          font-size: 12px;
          font-weight: 500;
          background: var(--bg-surface-elevated);
          color: var(--text-secondary);
          border: 1px solid var(--border-default);
          transition: all var(--transition-fast);
        }

        .action-btn:hover {
          background: var(--bg-surface-hover);
          color: var(--text-primary);
          border-color: var(--border-strong);
        }

        .action-btn.primary {
          background: rgba(90, 158, 143, 0.15);
          color: var(--accent-primary);
          border-color: rgba(90, 158, 143, 0.3);
        }

        .action-btn.primary:hover {
          background: rgba(90, 158, 143, 0.25);
        }

        .action-btn.active {
          background: rgba(196, 149, 106, 0.15);
          color: var(--accent-secondary);
          border-color: rgba(196, 149, 106, 0.3);
        }

        .action-btn.danger:hover {
          background: rgba(201, 107, 107, 0.15);
          color: var(--status-error);
          border-color: rgba(201, 107, 107, 0.3);
        }

        .full-view-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.55);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1500;
          animation: fadeIn 120ms ease;
        }

        .full-view-box {
          background: var(--bg-surface);
          border: 1px solid var(--border-default);
          border-radius: var(--radius-lg);
          width: 400px;
          max-height: 70vh;
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-lg);
          overflow: hidden;
          animation: slideUp 180ms ease;
        }

        @keyframes slideUp {
          from { transform: translateY(10px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .full-view-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          border-bottom: 1px solid var(--border-subtle);
          background: var(--bg-surface-elevated);
          flex-shrink: 0;
        }

        .full-view-content {
          font-family: var(--font-mono);
          font-size: 12px;
          color: var(--text-primary);
          line-height: 1.6;
          padding: 14px;
          overflow-y: auto;
          white-space: pre-wrap;
          word-break: break-all;
          margin: 0;
          flex: 1;
        }

        .fv-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: var(--radius-sm);
          font-size: 12px;
          font-weight: 500;
          background: rgba(90, 158, 143, 0.15);
          color: var(--accent-primary);
          border: 1px solid rgba(90, 158, 143, 0.3);
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .fv-btn:hover {
          background: rgba(90, 158, 143, 0.25);
        }

        .fv-close {
          background: var(--bg-surface-elevated);
          color: var(--text-muted);
          border: 1px solid var(--border-default);
        }

        .fv-close:hover {
          color: var(--status-error);
          background: rgba(201, 107, 107, 0.1);
        }
      `}</style>
    </div>
  );
}
