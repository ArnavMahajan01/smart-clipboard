import { open } from '@tauri-apps/plugin-shell';

const PRO_FEATURES = [
  {
    title: 'Advanced Storage Engine',
    desc: 'Faster SQLite indexing for 10,000+ item history with no slowdown.',
  },
  {
    title: 'Cross-Device Sync',
    desc: 'Sync your clipboard across all devices with end-to-end encryption.',
  },
  {
    title: 'Smart Context Ranking',
    desc: 'App/window-aware ranking — shows what you need based on where you are.',
  },
  {
    title: 'Snippet Pinning & Folders',
    desc: 'Pin snippets permanently and organize them into custom folders.',
  },
  {
    title: 'Cloud Backup & Restore',
    desc: 'Auto-backup your history and restore it on a new machine instantly.',
  },
];

export function ProModal({ onClose }: { onClose: () => void }) {
  const handleBuy = async () => {
    try {
      await open('https://gumroad.com/l/clipmind-pro');
    } catch (_) {}
  };

  return (
    <div className="pro-overlay" onClick={onClose}>
      <div className="pro-box" onClick={e => e.stopPropagation()}>
        <div className="pro-header">
          <div>
            <div className="pro-badge">PRO</div>
            <h2 className="pro-title">ClipMind Pro</h2>
            <p className="pro-sub">One-time purchase · No subscription</p>
          </div>
          <button className="pro-close" onClick={onClose}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="pro-features">
          {PRO_FEATURES.map((f, i) => (
            <div key={i} className="pro-feature-row">
              <div className="pro-check">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
              <div>
                <div className="pro-feature-title">{f.title}</div>
                <div className="pro-feature-desc">{f.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="pro-footer">
          <button className="pro-buy-btn" onClick={handleBuy}>
            Get Pro — One-time Purchase
          </button>
          <p className="pro-note">Already have a key? Enter it in Settings → Pro License</p>
        </div>
      </div>
      <style>{`
        .pro-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.55);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2000;
          animation: fadeIn 150ms ease;
        }

        .pro-box {
          background: var(--bg-surface);
          border: 1px solid var(--border-default);
          border-radius: var(--radius-lg);
          width: 380px;
          max-height: 80vh;
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-lg);
          overflow: hidden;
          animation: slideUp 200ms ease;
        }

        @keyframes slideUp {
          from { transform: translateY(12px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .pro-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          padding: 20px 20px 16px;
          border-bottom: 1px solid var(--border-subtle);
        }

        .pro-badge {
          display: inline-block;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          color: var(--accent-secondary);
          background: rgba(196, 149, 106, 0.15);
          border: 1px solid rgba(196, 149, 106, 0.3);
          border-radius: 4px;
          padding: 2px 6px;
          margin-bottom: 6px;
        }

        .pro-title {
          font-size: 17px;
          font-weight: 700;
          color: var(--text-primary);
          line-height: 1.2;
        }

        .pro-sub {
          font-size: 12px;
          color: var(--text-muted);
          margin-top: 3px;
        }

        .pro-close {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          color: var(--text-muted);
          transition: all var(--transition-fast);
          flex-shrink: 0;
        }

        .pro-close:hover {
          background: var(--bg-surface-elevated);
          color: var(--text-primary);
        }

        .pro-features {
          padding: 12px 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          overflow-y: auto;
        }

        .pro-feature-row {
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }

        .pro-check {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: rgba(90, 158, 143, 0.15);
          border: 1px solid rgba(90, 158, 143, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--accent-primary);
          flex-shrink: 0;
          margin-top: 1px;
        }

        .pro-feature-title {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-primary);
          margin-bottom: 2px;
        }

        .pro-feature-desc {
          font-size: 12px;
          color: var(--text-muted);
          line-height: 1.5;
        }

        .pro-footer {
          padding: 16px 20px;
          border-top: 1px solid var(--border-subtle);
          display: flex;
          flex-direction: column;
          gap: 8px;
          align-items: center;
        }

        .pro-buy-btn {
          width: 100%;
          padding: 10px;
          border-radius: var(--radius-md);
          font-size: 13px;
          font-weight: 600;
          background: rgba(90, 158, 143, 0.25);
          color: var(--accent-primary);
          border: 1px solid rgba(90, 158, 143, 0.5);
          transition: all var(--transition-fast);
          cursor: pointer;
        }

        .pro-buy-btn:hover {
          background: rgba(90, 158, 143, 0.35);
        }

        .pro-note {
          font-size: 11px;
          color: var(--text-muted);
          text-align: center;
        }
      `}</style>
    </div>
  );
}
