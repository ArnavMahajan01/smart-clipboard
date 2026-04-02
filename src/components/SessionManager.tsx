import React, { useState } from 'react';
import { Session, ClipboardItem } from '../types';
import { formatTimeAgo } from '../utils/contentDetection';

interface SessionManagerProps {
  sessions: Session[];
  items: ClipboardItem[];
  onCreateSession: (name: string, description?: string, color?: string) => Promise<Session | null>;
  onDeleteSession: (id: number) => void;
  onAddToSession: (itemId: number, sessionId: number) => void;
}

const SESSION_COLORS = [
  '#5a9e8f', '#c4956a', '#6b8fc9', '#c9a86b',
  '#9e5a8f', '#6bc98a', '#c96b6b', '#8f9e5a',
];

export function SessionManager({
  sessions,
  items,
  onCreateSession,
  onDeleteSession,
  onAddToSession: _onAddToSession,
}: SessionManagerProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedColor, setSelectedColor] = useState(SESSION_COLORS[0]);
  const [expandedSession, setExpandedSession] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setIsCreating(true);
    const session = await onCreateSession(newName.trim(), newDesc.trim() || undefined, selectedColor);
    setIsCreating(false);
    if (session) {
      setNewName('');
      setNewDesc('');
      setSelectedColor(SESSION_COLORS[0]);
      setShowCreateForm(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCreate();
    }
    if (e.key === 'Escape') {
      setShowCreateForm(false);
      setNewName('');
    }
  };

  const sessionItems = (sessionId: number) =>
    items.filter(item => item.session_id === sessionId);

  return (
    <div className="session-manager">
      <div className="session-header">
        <h3 className="section-title">Sessions</h3>
        <button
          className="create-btn"
          onClick={() => setShowCreateForm(v => !v)}
          title="Create new session"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12h14M12 5v14"/>
          </svg>
          New
        </button>
      </div>

      {showCreateForm && (
        <div className="create-form" onKeyDown={handleKeyDown}>
          <input
            type="text"
            placeholder="Session name..."
            value={newName}
            onChange={e => setNewName(e.target.value)}
            className="form-input"
            autoFocus
            maxLength={50}
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={newDesc}
            onChange={e => setNewDesc(e.target.value)}
            className="form-input"
            maxLength={120}
          />
          <div className="color-picker">
            <span className="color-label">Color</span>
            <div className="color-swatches">
              {SESSION_COLORS.map(color => (
                <button
                  key={color}
                  className={`color-swatch ${selectedColor === color ? 'active' : ''}`}
                  style={{ background: color }}
                  onClick={() => setSelectedColor(color)}
                  title={color}
                />
              ))}
            </div>
          </div>
          <div className="form-actions">
            <button
              className="form-btn cancel"
              onClick={() => { setShowCreateForm(false); setNewName(''); }}
            >
              Cancel
            </button>
            <button
              className="form-btn create"
              onClick={handleCreate}
              disabled={!newName.trim() || isCreating}
            >
              {isCreating ? 'Creating...' : 'Create'}
            </button>
          </div>
        </div>
      )}

      <div className="session-list">
        {sessions.length === 0 ? (
          <div className="sessions-empty">
            <div className="empty-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <p>No sessions yet</p>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Create a session to group related clips</p>
          </div>
        ) : (
          sessions.map(session => {
            const isExpanded = expandedSession === session.id;
            const sItems = sessionItems(session.id);

            return (
              <div
                key={session.id}
                className={`session-card ${isExpanded ? 'expanded' : ''}`}
              >
                <div
                  className="session-card-header"
                  onClick={() => setExpandedSession(isExpanded ? null : session.id)}
                >
                  <div className="session-color-dot" style={{ background: session.color || 'var(--accent-primary)' }} />
                  <div className="session-info">
                    <span className="session-name">{session.name}</span>
                    {session.description && (
                      <span className="session-desc">{session.description}</span>
                    )}
                  </div>
                  <div className="session-meta">
                    <span className="session-count">{session.item_count} items</span>
                    <span className="session-time">{formatTimeAgo(session.created_at)}</span>
                    <button
                      className="session-delete"
                      onClick={(e) => { e.stopPropagation(); onDeleteSession(session.id); }}
                      title="Delete session"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6 6 18M6 6l12 12"/>
                      </svg>
                    </button>
                    <svg
                      className={`chevron ${isExpanded ? 'open' : ''}`}
                      width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    >
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </div>
                </div>

                {isExpanded && (
                  <div className="session-items">
                    {sItems.length === 0 ? (
                      <p className="no-items">No items in this session</p>
                    ) : (
                      sItems.map(item => (
                        <div key={item.id} className="session-item">
                          <span className={`badge ${item.content_type}`}>{item.content_type}</span>
                          <span className="session-item-content">
                            {item.content.slice(0, 60)}{item.content.length > 60 ? '…' : ''}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <style>{`
        .session-manager {
          display: flex;
          flex-direction: column;
          height: 100%;
          overflow: hidden;
        }

        .session-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 14px 10px;
          border-bottom: 1px solid var(--border-subtle);
        }

        .section-title {
          font-size: 13px;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .create-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 5px 10px;
          border-radius: var(--radius-sm);
          font-size: 12px;
          font-weight: 500;
          background: rgba(90, 158, 143, 0.15);
          color: var(--accent-primary);
          border: 1px solid rgba(90, 158, 143, 0.3);
          transition: all var(--transition-fast);
        }

        .create-btn:hover {
          background: rgba(90, 158, 143, 0.25);
        }

        .create-form {
          padding: 12px 14px;
          border-bottom: 1px solid var(--border-subtle);
          display: flex;
          flex-direction: column;
          gap: 8px;
          background: var(--bg-surface);
          animation: fadeIn var(--transition-normal) ease;
        }

        .form-input {
          width: 100%;
          font-size: 13px;
        }

        .color-picker {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .color-label {
          font-size: 12px;
          color: var(--text-muted);
        }

        .color-swatches {
          display: flex;
          gap: 6px;
        }

        .color-swatch {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          border: 2px solid transparent;
          transition: all var(--transition-fast);
        }

        .color-swatch.active {
          border-color: var(--text-primary);
          transform: scale(1.15);
        }

        .color-swatch:hover {
          transform: scale(1.1);
        }

        .form-actions {
          display: flex;
          gap: 8px;
          justify-content: flex-end;
        }

        .form-btn {
          padding: 5px 14px;
          border-radius: var(--radius-sm);
          font-size: 12px;
          font-weight: 500;
        }

        .form-btn.cancel {
          background: var(--bg-surface-elevated);
          color: var(--text-secondary);
          border: 1px solid var(--border-default);
        }

        .form-btn.cancel:hover {
          color: var(--text-primary);
        }

        .form-btn.create {
          background: rgba(90, 158, 143, 0.2);
          color: var(--accent-primary);
          border: 1px solid rgba(90, 158, 143, 0.4);
        }

        .form-btn.create:hover:not(:disabled) {
          background: rgba(90, 158, 143, 0.3);
        }

        .session-list {
          flex: 1;
          overflow-y: auto;
          padding: 8px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .sessions-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          flex: 1;
          gap: 8px;
          padding: 40px 20px;
          color: var(--text-muted);
        }

        .sessions-empty .empty-icon {
          color: var(--border-strong);
          margin-bottom: 4px;
        }

        .sessions-empty p {
          font-size: 13px;
          color: var(--text-secondary);
        }

        .session-card {
          background: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-md);
          overflow: hidden;
          transition: border-color var(--transition-fast);
        }

        .session-card:hover,
        .session-card.expanded {
          border-color: var(--border-default);
        }

        .session-card-header {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          cursor: pointer;
        }

        .session-color-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .session-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .session-name {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-primary);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .session-desc {
          font-size: 11px;
          color: var(--text-muted);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .session-meta {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }

        .session-count {
          font-size: 11px;
          color: var(--text-muted);
        }

        .session-time {
          font-size: 11px;
          color: var(--text-muted);
        }

        .session-delete {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          color: var(--text-muted);
          transition: all var(--transition-fast);
          opacity: 0;
        }

        .session-card-header:hover .session-delete {
          opacity: 1;
        }

        .session-delete:hover {
          background: rgba(201, 107, 107, 0.2);
          color: var(--status-error);
        }

        .chevron {
          color: var(--text-muted);
          transition: transform var(--transition-fast);
        }

        .chevron.open {
          transform: rotate(180deg);
        }

        .session-items {
          border-top: 1px solid var(--border-subtle);
          padding: 8px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .no-items {
          font-size: 12px;
          color: var(--text-muted);
          padding: 4px 4px;
        }

        .session-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 5px 8px;
          border-radius: var(--radius-sm);
          background: var(--bg-surface-elevated);
        }

        .session-item-content {
          font-size: 12px;
          color: var(--text-secondary);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      `}</style>
    </div>
  );
}
