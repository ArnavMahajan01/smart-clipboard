import { useState, useEffect, useCallback, useRef } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { useClipboard } from './hooks/useClipboard';
import { SearchBar } from './components/SearchBar';
import { ClipboardList } from './components/ClipboardList';
import { SessionManager } from './components/SessionManager';
import { Settings } from './components/Settings';
import { ProModal } from './components/ProModal';

type Tab = 'history' | 'sessions' | 'settings';

function TitleBar({ onClose }: { onClose: () => void }) {
  return (
    <div className="title-bar" data-tauri-drag-region>
      <div className="title-bar-left" data-tauri-drag-region>
        <div className="app-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
            <path d="M12 12h2M12 15h2M10 12h.01M10 15h.01"/>
          </svg>
        </div>
        <span className="app-name">ClipMind</span>
      </div>
      <div className="title-bar-actions">
        <button
          className="window-btn close-btn"
          onClick={onClose}
          title="Close"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M18 6 6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
      <style>{`
        .title-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 38px;
          padding: 0 12px;
          background: var(--bg-base);
          border-bottom: 1px solid var(--border-subtle);
          cursor: grab;
          flex-shrink: 0;
          user-select: none;
        }

        .title-bar-left {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .app-icon {
          color: var(--accent-primary);
          display: flex;
          align-items: center;
          pointer-events: none;
        }

        .app-name {
          font-size: 13px;
          font-weight: 600;
          color: var(--text-primary);
          letter-spacing: -0.01em;
          pointer-events: none;
        }

        .title-bar-actions {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .window-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          transition: all var(--transition-fast);
          cursor: pointer;
        }

        .close-btn {
          color: var(--text-muted);
        }

        .close-btn:hover {
          background: rgba(201, 107, 107, 0.2);
          color: var(--status-error);
        }
      `}</style>
    </div>
  );
}

function TabBar({ activeTab, onChange, itemCount }: {
  activeTab: Tab;
  onChange: (tab: Tab) => void;
  itemCount: number;
}) {
  return (
    <div className="tab-bar">
      {(['history', 'sessions', 'settings'] as Tab[]).map(tab => (
        <button
          key={tab}
          className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
          onClick={() => onChange(tab)}
        >
          {tab === 'history' && (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
            </svg>
          )}
          {tab === 'sessions' && (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
          )}
          {tab === 'settings' && (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          )}
          <span>{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
          {tab === 'history' && itemCount > 0 && (
            <span className="tab-count">{itemCount}</span>
          )}
        </button>
      ))}
      <style>{`
        .tab-bar {
          display: flex;
          background: var(--bg-surface);
          border-bottom: 1px solid var(--border-subtle);
          padding: 0 6px;
          flex-shrink: 0;
        }

        .tab-btn {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 8px 12px;
          font-size: 12px;
          font-weight: 500;
          color: var(--text-muted);
          border-bottom: 2px solid transparent;
          border-radius: 0;
          transition: all var(--transition-fast);
          position: relative;
          bottom: -1px;
        }

        .tab-btn:hover {
          color: var(--text-secondary);
        }

        .tab-btn.active {
          color: var(--accent-primary);
          border-bottom-color: var(--accent-primary);
        }

        .tab-count {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 18px;
          height: 16px;
          padding: 0 4px;
          border-radius: 8px;
          font-size: 10px;
          font-weight: 600;
          background: rgba(90, 158, 143, 0.2);
          color: var(--accent-primary);
          font-variant-numeric: tabular-nums;
        }
      `}</style>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('history');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showProModal, setShowProModal] = useState(false);
  const appRef = useRef<HTMLDivElement>(null);

  const {
    filteredItems,
    sessions,
    settings,
    isLoading,
    searchQuery,
    setSearchQuery,
    copyItem,
    deleteItem,
    pinItem,
    addToSession,
    createSession,
    deleteSession,
    updateSettings,
    validateLicense,
    lastCopiedId,
  } = useClipboard();

  const handleClose = useCallback(async () => {
    try {
      await getCurrentWindow().hide();
    } catch (_) {
      try {
        await getCurrentWindow().close();
      } catch (_) {}
    }
  }, []);

  // Reset selection when items change
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  // Clamp selected index
  useEffect(() => {
    if (selectedIndex >= filteredItems.length && filteredItems.length > 0) {
      setSelectedIndex(filteredItems.length - 1);
    }
  }, [filteredItems.length, selectedIndex]);

  // Global keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'history') return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev => Math.min(prev + 1, filteredItems.length - 1));
          break;

        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => Math.max(prev - 1, 0));
          break;

        case 'Enter':
          if (filteredItems[selectedIndex]) {
            e.preventDefault();
            copyItem(filteredItems[selectedIndex].id);
          }
          break;

        case 'Escape':
          if (searchQuery) {
            setSearchQuery('');
          } else {
            handleClose();
          }
          break;

        case 'p':
        case 'P':
          if ((e.ctrlKey || e.metaKey) && filteredItems[selectedIndex]) {
            e.preventDefault();
            const item = filteredItems[selectedIndex];
            pinItem(item.id, !item.is_pinned);
          }
          break;

        case 'd':
        case 'D':
          if ((e.ctrlKey || e.metaKey) && filteredItems[selectedIndex]) {
            e.preventDefault();
            deleteItem(filteredItems[selectedIndex].id);
          }
          break;

        case 'Tab':
          e.preventDefault();
          setActiveTab(prev => {
            const tabs: Tab[] = ['history', 'sessions', 'settings'];
            const idx = tabs.indexOf(prev);
            return tabs[(idx + 1) % tabs.length];
          });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, filteredItems, selectedIndex, searchQuery, copyItem, deleteItem, pinItem, setSearchQuery, handleClose]);

  return (
    <div className="app" ref={appRef}>
      <TitleBar onClose={handleClose} />
      <TabBar activeTab={activeTab} onChange={setActiveTab} itemCount={filteredItems.length} />

      <div className="app-content">
        {activeTab === 'history' && (
          <>
            {!settings?.pro_license && (
              <button className="pro-banner" onClick={() => setShowProModal(true)}>
                <span className="pro-banner-text">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                  Unlock Pro features
                </span>
                <span className="pro-banner-arrow">→</span>
              </button>
            )}
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              onEscape={handleClose}
              itemCount={filteredItems.length}
              isLoading={isLoading}
            />
            <ClipboardList
              items={filteredItems}
              sessions={sessions}
              selectedIndex={selectedIndex}
              searchQuery={searchQuery}
              lastCopiedId={lastCopiedId}
              onCopy={copyItem}
              onDelete={deleteItem}
              onPin={pinItem}
              onAddToSession={addToSession}
              onSelectIndex={setSelectedIndex}
            />
          </>
        )}

        {activeTab === 'sessions' && (
          <SessionManager
            sessions={sessions}
            items={filteredItems}
            onCreateSession={createSession}
            onDeleteSession={deleteSession}
            onAddToSession={addToSession}
          />
        )}

        {activeTab === 'settings' && (
          <Settings
            settings={settings}
            onUpdate={updateSettings}
            onValidateLicense={validateLicense}
            onShowPro={() => setShowProModal(true)}
          />
        )}
      </div>

      {showProModal && <ProModal onClose={() => setShowProModal(false)} />}

      <div className="status-bar">
        <span className="status-left">
          {activeTab === 'history' && (
            <>
              <kbd>↑↓</kbd> navigate
              <kbd>↵</kbd> copy
              <kbd>⎋</kbd> close
            </>
          )}
        </span>
        <span className="status-right">v0.1.0</span>
      </div>

      <style>{`
        .app {
          display: flex;
          flex-direction: column;
          height: 100vh;
          width: 100%;
          background: var(--bg-base);
          overflow: hidden;
        }

        .app-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          min-height: 0;
        }

        .status-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 4px 12px;
          border-top: 1px solid var(--border-subtle);
          background: var(--bg-surface);
          flex-shrink: 0;
        }

        .status-left {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          color: var(--text-muted);
        }

        .status-right {
          font-size: 11px;
          color: var(--text-muted);
          font-variant-numeric: tabular-nums;
        }

        kbd {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 1px 4px;
          border-radius: 3px;
          font-size: 10px;
          font-family: var(--font-mono);
          background: var(--bg-surface-elevated);
          color: var(--text-secondary);
          border: 1px solid var(--border-default);
          line-height: 1.4;
        }

        .pro-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 7px 14px;
          background: rgba(196, 149, 106, 0.08);
          border-bottom: 1px solid rgba(196, 149, 106, 0.2);
          cursor: pointer;
          transition: background var(--transition-fast);
          width: 100%;
          text-align: left;
        }

        .pro-banner:hover {
          background: rgba(196, 149, 106, 0.14);
        }

        .pro-banner-text {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: var(--accent-secondary);
          font-weight: 500;
        }

        .pro-banner-arrow {
          font-size: 12px;
          color: var(--accent-secondary);
          opacity: 0.6;
        }
      `}</style>
    </div>
  );
}
