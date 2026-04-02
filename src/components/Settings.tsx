import { useState } from 'react';
import { AppSettings } from '../types';

interface SettingsProps {
  settings: AppSettings | null;
  onUpdate: (settings: AppSettings) => Promise<void>;
  onValidateLicense: (key: string) => Promise<boolean>;
  onShowPro: () => void;
}

const SHORTCUT_OPTIONS = [
  'Ctrl+Shift+V',
  'Ctrl+Alt+V',
  'Ctrl+Shift+C',
  'Alt+V',
  'Super+V',
];

export function Settings({ settings, onUpdate, onValidateLicense, onShowPro }: SettingsProps) {
  const [local, setLocal] = useState<AppSettings | null>(settings);
  const [licenseInput, setLicenseInput] = useState(settings?.pro_license || '');
  const [licenseStatus, setLicenseStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const s = local || settings;
  if (!s) {
    return (
      <div style={{ padding: 20, color: 'var(--text-muted)', textAlign: 'center' }}>
        Loading settings...
      </div>
    );
  }

  const update = (partial: Partial<AppSettings>) => {
    setLocal(prev => prev ? { ...prev, ...partial } : null);
  };

  const handleSave = async () => {
    if (!local) return;
    setIsSaving(true);
    try {
      await onUpdate(local);
      setSaveMsg('Settings saved!');
      setTimeout(() => setSaveMsg(null), 2000);
    } catch (err) {
      setSaveMsg('Failed to save settings');
    }
    setIsSaving(false);
  };

  const handleValidateLicense = async () => {
    if (!licenseInput.trim()) return;
    setLicenseStatus('checking');
    const valid = await onValidateLicense(licenseInput.trim());
    setLicenseStatus(valid ? 'valid' : 'invalid');
    if (valid) {
      update({ pro_license: licenseInput.trim() });
    }
    setTimeout(() => setLicenseStatus('idle'), 3000);
  };

  return (
    <div className="settings-panel">
      <div className="settings-header">
        <h3 className="section-title">Settings</h3>
      </div>

      <div className="settings-body">
        {/* History */}
        <div className="settings-section">
          <h4 className="settings-section-title">History</h4>

          <div className="setting-row">
            <div className="setting-info">
              <label className="setting-label">Max History Items</label>
              <span className="setting-desc">Maximum items to keep in clipboard history</span>
            </div>
            <input
              type="number"
              className="setting-input number-input"
              value={s.max_history}
              min={50}
              max={10000}
              step={50}
              onChange={e => update({ max_history: parseInt(e.target.value) || 500 })}
            />
          </div>
        </div>

        {/* Behavior */}
        <div className="settings-section">
          <h4 className="settings-section-title">Behavior</h4>

          <div className="setting-row">
            <div className="setting-info">
              <label className="setting-label">Auto-format Code</label>
              <span className="setting-desc">Automatically format detected code blocks</span>
            </div>
            <Toggle
              value={s.auto_format_code}
              onChange={v => update({ auto_format_code: v })}
            />
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <label className="setting-label">Clean URLs</label>
              <span className="setting-desc">Remove tracking parameters (utm_, fbclid, etc.)</span>
            </div>
            <Toggle
              value={s.clean_urls}
              onChange={v => update({ clean_urls: v })}
            />
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <label className="setting-label">Normalize Whitespace</label>
              <span className="setting-desc">Collapse multiple spaces and trim content</span>
            </div>
            <Toggle
              value={s.normalize_whitespace}
              onChange={v => update({ normalize_whitespace: v })}
            />
          </div>
        </div>

        {/* App */}
        <div className="settings-section">
          <h4 className="settings-section-title">Application</h4>

          <div className="setting-row">
            <div className="setting-info">
              <label className="setting-label">Launch at Startup</label>
              <span className="setting-desc">Start ClipMind when you log in</span>
            </div>
            <Toggle
              value={s.launch_at_startup}
              onChange={v => update({ launch_at_startup: v })}
            />
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <label className="setting-label">Show in Tray</label>
              <span className="setting-desc">Keep ClipMind in the system tray</span>
            </div>
            <Toggle
              value={s.show_in_tray}
              onChange={v => update({ show_in_tray: v })}
            />
          </div>

          <div className="setting-row">
            <div className="setting-info">
              <label className="setting-label">Global Shortcut</label>
              <span className="setting-desc">Keyboard shortcut to toggle ClipMind</span>
            </div>
            <select
              className="setting-select"
              value={s.global_shortcut}
              onChange={e => update({ global_shortcut: e.target.value })}
            >
              {SHORTCUT_OPTIONS.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Pro License */}
        <div className="settings-section">
          <h4 className="settings-section-title">Pro License</h4>

          {!s.pro_license && (
            <button
              className="view-pro-btn"
              onClick={onShowPro}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
              View Pro Features
            </button>
          )}

          <div className="license-row">
            <div className="setting-info">
              <label className="setting-label">License Key</label>
              <span className="setting-desc">
                {s.pro_license
                  ? '✓ Pro features enabled'
                  : 'Enter your license key to unlock Pro features'}
              </span>
            </div>
            <div className="license-input-group">
              <input
                type="text"
                className="setting-input license-input"
                placeholder="XXXX-XXXX-XXXX-XXXX"
                value={licenseInput}
                onChange={e => setLicenseInput(e.target.value)}
                spellCheck={false}
              />
              <button
                className={`validate-btn ${licenseStatus}`}
                onClick={handleValidateLicense}
                disabled={!licenseInput.trim() || licenseStatus === 'checking'}
              >
                {licenseStatus === 'checking' ? 'Checking...'
                  : licenseStatus === 'valid' ? '✓ Valid'
                  : licenseStatus === 'invalid' ? '✗ Invalid'
                  : 'Validate'}
              </button>
            </div>
          </div>
        </div>

        {/* Data */}
        <div className="settings-section">
          <h4 className="settings-section-title">Data</h4>

          <div className="setting-row">
            <div className="setting-info">
              <label className="setting-label">Sync</label>
              <span className="setting-desc">Sync clipboard history across devices (Pro)</span>
            </div>
            <Toggle
              value={s.sync_enabled}
              onChange={v => update({ sync_enabled: v })}
              disabled={!s.pro_license}
            />
          </div>

          <div className="data-actions">
            <button className="data-btn">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" x2="12" y1="15" y2="3"/>
              </svg>
              Export Data
            </button>
            <button className="data-btn">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" x2="12" y1="3" y2="15"/>
              </svg>
              Import Data
            </button>
          </div>
        </div>
      </div>

      <div className="settings-footer">
        {saveMsg && (
          <span className={`save-msg ${saveMsg.includes('Failed') ? 'error' : 'success'}`}>
            {saveMsg}
          </span>
        )}
        <button
          className="save-btn"
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <style>{`
        .settings-panel {
          display: flex;
          flex-direction: column;
          height: 100%;
          overflow: hidden;
        }

        .settings-header {
          padding: 12px 14px 10px;
          border-bottom: 1px solid var(--border-subtle);
          flex-shrink: 0;
        }

        .settings-body {
          flex: 1;
          overflow-y: auto;
          padding: 8px 0;
        }

        .settings-section {
          padding: 0 14px 16px;
          border-bottom: 1px solid var(--border-subtle);
          margin-bottom: 0;
        }

        .settings-section:last-child {
          border-bottom: none;
        }

        .settings-section-title {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
          padding: 12px 0 8px;
        }

        .setting-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 7px 0;
        }

        .setting-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }

        .setting-label {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-primary);
        }

        .setting-desc {
          font-size: 11px;
          color: var(--text-muted);
          line-height: 1.4;
        }

        .setting-input {
          font-size: 13px;
          background: var(--bg-surface-elevated);
          border: 1px solid var(--border-default);
          color: var(--text-primary);
          border-radius: var(--radius-sm);
          padding: 5px 9px;
          outline: none;
          transition: border-color var(--transition-fast);
        }

        .setting-input:focus {
          border-color: var(--accent-primary);
        }

        .number-input {
          width: 80px;
          flex-shrink: 0;
          text-align: right;
        }

        .setting-select {
          font-size: 12px;
          background: var(--bg-surface-elevated);
          border: 1px solid var(--border-default);
          color: var(--text-primary);
          border-radius: var(--radius-sm);
          padding: 5px 8px;
          outline: none;
          cursor: pointer;
          flex-shrink: 0;
        }

        .license-row {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .license-input-group {
          display: flex;
          gap: 8px;
        }

        .license-input {
          flex: 1;
          font-family: var(--font-mono);
          font-size: 12px;
        }

        .validate-btn {
          padding: 5px 12px;
          border-radius: var(--radius-sm);
          font-size: 12px;
          font-weight: 500;
          background: var(--bg-surface-elevated);
          color: var(--text-secondary);
          border: 1px solid var(--border-default);
          white-space: nowrap;
          transition: all var(--transition-fast);
          flex-shrink: 0;
        }

        .validate-btn:hover:not(:disabled) {
          background: var(--bg-surface-hover);
          color: var(--text-primary);
        }

        .validate-btn.valid {
          background: rgba(107, 201, 138, 0.15);
          color: var(--status-success);
          border-color: rgba(107, 201, 138, 0.3);
        }

        .validate-btn.invalid {
          background: rgba(201, 107, 107, 0.15);
          color: var(--status-error);
          border-color: rgba(201, 107, 107, 0.3);
        }

        .data-actions {
          display: flex;
          gap: 8px;
          margin-top: 4px;
        }

        .data-btn {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 6px 12px;
          border-radius: var(--radius-sm);
          font-size: 12px;
          background: var(--bg-surface-elevated);
          color: var(--text-secondary);
          border: 1px solid var(--border-default);
          transition: all var(--transition-fast);
        }

        .data-btn:hover {
          background: var(--bg-surface-hover);
          color: var(--text-primary);
        }

        .settings-footer {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 12px;
          padding: 10px 14px;
          border-top: 1px solid var(--border-subtle);
          flex-shrink: 0;
          background: var(--bg-base);
        }

        .save-msg {
          font-size: 12px;
        }

        .save-msg.success { color: var(--status-success); }
        .save-msg.error { color: var(--status-error); }

        .save-btn {
          padding: 6px 16px;
          border-radius: var(--radius-sm);
          font-size: 13px;
          font-weight: 500;
          background: rgba(90, 158, 143, 0.2);
          color: var(--accent-primary);
          border: 1px solid rgba(90, 158, 143, 0.4);
          transition: all var(--transition-fast);
        }

        .save-btn:hover:not(:disabled) {
          background: rgba(90, 158, 143, 0.3);
        }

        .section-title {
          font-size: 13px;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .view-pro-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: var(--radius-sm);
          font-size: 12px;
          font-weight: 500;
          background: rgba(196, 149, 106, 0.1);
          color: var(--accent-secondary);
          border: 1px solid rgba(196, 149, 106, 0.25);
          cursor: pointer;
          transition: all var(--transition-fast);
          margin-bottom: 10px;
          width: 100%;
        }

        .view-pro-btn:hover {
          background: rgba(196, 149, 106, 0.18);
        }
      `}</style>
    </div>
  );
}

interface ToggleProps {
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}

function Toggle({ value, onChange, disabled }: ToggleProps) {
  return (
    <button
      className={`toggle ${value ? 'on' : 'off'} ${disabled ? 'disabled' : ''}`}
      onClick={() => !disabled && onChange(!value)}
      role="switch"
      aria-checked={value}
      disabled={disabled}
    >
      <span className="toggle-thumb" />
      <style>{`
        .toggle {
          width: 36px;
          height: 20px;
          border-radius: 10px;
          position: relative;
          transition: background var(--transition-fast);
          flex-shrink: 0;
          border: none;
          cursor: pointer;
        }

        .toggle.on {
          background: var(--accent-primary);
        }

        .toggle.off {
          background: var(--border-default);
        }

        .toggle.disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .toggle-thumb {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: white;
          transition: transform var(--transition-fast);
          box-shadow: 0 1px 3px rgba(0,0,0,0.3);
        }

        .toggle.on .toggle-thumb {
          transform: translateX(16px);
        }
      `}</style>
    </button>
  );
}
