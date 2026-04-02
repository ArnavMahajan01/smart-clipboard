import React, { useRef, useEffect } from 'react';
import { Session, ClipboardItem as ClipboardItemType } from '../types';
import { ClipboardItemCard } from './ClipboardItem';

interface ContextMenuState {
  x: number;
  y: number;
  item: ClipboardItemType;
  step: 'main' | 'sessions';
}

interface ClipboardListProps {
  items: ClipboardItemType[];
  sessions: Session[];
  selectedIndex: number;
  searchQuery: string;
  lastCopiedId: number | null;
  onCopy: (id: number) => void;
  onDelete: (id: number) => void;
  onPin: (id: number, pinned: boolean) => void;
  onAddToSession: (itemId: number, sessionId: number) => void;
  onSelectIndex: (index: number) => void;
}

export function ClipboardList({
  items,
  sessions,
  selectedIndex,
  searchQuery,
  lastCopiedId,
  onCopy,
  onDelete,
  onPin,
  onAddToSession,
  onSelectIndex,
}: ClipboardListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = React.useState<ContextMenuState | null>(null);

  // Sort: pinned first, then most recently used
  const sortedItems = [...items].sort((a, b) => {
    if (a.is_pinned && !b.is_pinned) return -1;
    if (!a.is_pinned && b.is_pinned) return 1;
    return b.last_used_at.localeCompare(a.last_used_at);
  });

  // Scroll selected item into view
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedIndex]);

  // Close context menu on click outside
  useEffect(() => {
    if (!contextMenu) return;
    const handler = () => setContextMenu(null);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [contextMenu]);

  const handleContextMenu = (e: React.MouseEvent, item: ClipboardItemType) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, item, step: 'main' });
  };

  if (items.length === 0) {
    return (
      <div className="list-empty">
        {searchQuery ? (
          <>
            <div className="empty-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.35-4.35"/>
              </svg>
            </div>
            <p className="empty-title">No results for "{searchQuery}"</p>
            <p className="empty-sub">Try a different search term</p>
          </>
        ) : (
          <>
            <div className="empty-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
              </svg>
            </div>
            <p className="empty-title">Clipboard is empty</p>
            <p className="empty-sub">Copy something to get started</p>
          </>
        )}
        <style>{`
          .list-empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            flex: 1;
            gap: 8px;
            padding: 40px 20px;
            color: var(--text-muted);
          }
          .empty-icon {
            color: var(--border-strong);
            margin-bottom: 4px;
          }
          .empty-title {
            font-size: 14px;
            font-weight: 500;
            color: var(--text-secondary);
          }
          .empty-sub {
            font-size: 12px;
            color: var(--text-muted);
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="clip-list" ref={listRef} role="list">
      {sortedItems.map((item, index) => (
        <div
          key={item.id}
          ref={index === selectedIndex ? selectedRef : null}
        >
          <ClipboardItemCard
            item={item}
            index={index}
            isSelected={index === selectedIndex}
            isCopied={lastCopiedId === item.id}
            searchQuery={searchQuery}
            onCopy={onCopy}
            onDelete={onDelete}
            onPin={onPin}
            onContextMenu={handleContextMenu}
            onClick={() => onSelectIndex(index)}
          />
        </div>
      ))}

      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={e => e.stopPropagation()}
        >
          {contextMenu.step === 'main' ? (
            <>
              <button
                className="ctx-item"
                onClick={() => { onCopy(contextMenu.item.id); setContextMenu(null); }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                </svg>
                Copy
              </button>
              <button
                className="ctx-item"
                onClick={() => { onPin(contextMenu.item.id, !contextMenu.item.is_pinned); setContextMenu(null); }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill={contextMenu.item.is_pinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                  <line x1="12" x2="12" y1="17" y2="22"/>
                  <path d="M5 17H19V15L17 13V8L18 7V5H6V7L7 8V13L5 15V17Z"/>
                </svg>
                {contextMenu.item.is_pinned ? 'Unpin' : 'Pin'}
              </button>
              {sessions.length > 0 && (
                <button
                  className="ctx-item"
                  onClick={() => setContextMenu(prev => prev ? { ...prev, step: 'sessions' } : null)}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                  </svg>
                  Add to Session
                  <span style={{ marginLeft: 'auto', opacity: 0.5, fontSize: 10 }}>›</span>
                </button>
              )}
              <div className="ctx-divider" />
              <button
                className="ctx-item danger"
                onClick={() => { onDelete(contextMenu.item.id); setContextMenu(null); }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="m19 6-.867 12.142A2 2 0 0 1 16.138 20H7.862a2 2 0 0 1-1.995-1.858L5 6"/>
                </svg>
                Delete
              </button>
            </>
          ) : (
            <>
              <button
                className="ctx-item ctx-back"
                onClick={() => setContextMenu(prev => prev ? { ...prev, step: 'main' } : null)}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15 18 9 12 15 6"/>
                </svg>
                Back
              </button>
              <div className="ctx-divider" />
              {sessions.map(session => (
                <button
                  key={session.id}
                  className="ctx-item"
                  onClick={() => {
                    onAddToSession(contextMenu.item.id, session.id);
                    setContextMenu(null);
                  }}
                >
                  <span
                    style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: session.color || 'var(--accent-primary)',
                      display: 'inline-block', flexShrink: 0,
                    }}
                  />
                  {session.name}
                </button>
              ))}
            </>
          )}
        </div>
      )}

      <style>{`
        .clip-list {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
        }

        .context-menu {
          position: fixed;
          z-index: 1000;
          background: var(--bg-surface-elevated);
          border: 1px solid var(--border-default);
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-lg);
          padding: 4px;
          min-width: 140px;
          animation: fadeIn 100ms ease;
        }

        .ctx-item {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 100%;
          padding: 7px 10px;
          border-radius: var(--radius-sm);
          font-size: 13px;
          color: var(--text-secondary);
          transition: all var(--transition-fast);
          text-align: left;
        }

        .ctx-item:hover {
          background: var(--bg-surface-hover);
          color: var(--text-primary);
        }

        .ctx-item.danger:hover {
          background: rgba(201, 107, 107, 0.15);
          color: var(--status-error);
        }

        .ctx-divider {
          height: 1px;
          background: var(--border-subtle);
          margin: 3px 4px;
        }

        .ctx-back {
          font-size: 11px;
          opacity: 0.8;
        }
      `}</style>
    </div>
  );
}
