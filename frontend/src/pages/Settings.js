import { useEffect, useState } from 'react';
import {
  FiUser,
  FiSliders,
  FiBell,
  FiBookOpen,
  FiAlertTriangle,
  FiSave,
  FiLogOut,
  FiLock,
  FiMail,
  FiPhone,
  FiSun,
  FiMoon,
  FiMonitor,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useNotifications } from '../context/NotificationContext';
import { ConfirmDialog } from '../components';

const NAV = [
  { key: 'account', label: 'Account', icon: FiUser },
  { key: 'preferences', label: 'Preferences', icon: FiSliders },
  { key: 'notifications', label: 'Notifications', icon: FiBell },
  { key: 'library', label: 'Library Rules', icon: FiBookOpen },
  { key: 'danger', label: 'Danger Zone', icon: FiAlertTriangle },
];

export default function Settings() {
  const { user } = useAuth();
  const { settings, update, setNotification, reset } = useSettings();
  const { notify } = useNotifications();

  const [active, setActive] = useState('account');

  // --- Account section state ---
  const [account, setAccount] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [pwd, setPwd] = useState({ old: '', new: '', confirm: '' });
  const [pwdError, setPwdError] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  // --- Danger zone ---
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  // Keep account name in sync if user loads late
  useEffect(() => {
    setAccount({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    });
  }, [user]);

  const handleSaveAccount = async () => {
    if (!account.name.trim()) {
      notify('Name cannot be empty', 'error');
      return;
    }
    setSavingAccount(true);
    await new Promise((r) => setTimeout(r, 400));
    setSavingAccount(false);
    notify('Account details saved', 'success');
  };

  const handleChangePassword = async () => {
    setPwdError('');
    if (!pwd.old || !pwd.new || !pwd.confirm) {
      setPwdError('All password fields are required');
      return;
    }
    if (pwd.new.length < 6) {
      setPwdError('New password must be at least 6 characters');
      return;
    }
    if (pwd.new !== pwd.confirm) {
      setPwdError('New passwords do not match');
      return;
    }
    setSavingPwd(true);
    await new Promise((r) => setTimeout(r, 500));
    setSavingPwd(false);
    setPwd({ old: '', new: '', confirm: '' });
    notify('Password updated (mock)', 'success');
  };

  const themeOptions = [
    { value: 'light', label: 'Light', icon: FiSun },
    { value: 'dark', label: 'Dark', icon: FiMoon },
    { value: 'system', label: 'System', icon: FiMonitor },
  ];

  return (
    <div className="page-container">
      <div className="mb-4">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle mb-0">
          Manage your account, preferences, and notifications.
        </p>
      </div>

      <div className="settings-layout">
        {/* Left nav */}
        <aside className="settings-nav">
          {NAV.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`settings-nav-item ${active === key ? 'settings-nav-item-active' : ''} ${
                key === 'danger' ? 'settings-nav-item-danger' : ''
              }`}
              onClick={() => setActive(key)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </aside>

        {/* Content */}
        <div className="settings-content">
          {active === 'account' && (
            <div className="settings-section">
              <h3 className="settings-section-title">Account</h3>
              <p className="settings-section-sub">
                Your personal information and password.
              </p>

              <div className="settings-group">
                <div className="form-field">
                  <label className="form-label-sm">Full name</label>
                  <div className="input-icon">
                    <FiUser size={14} />
                    <input
                      type="text"
                      value={account.name}
                      onChange={(e) =>
                        setAccount((p) => ({ ...p, name: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label-sm">Email (read-only)</label>
                  <div className="input-icon input-icon-disabled">
                    <FiMail size={14} />
                    <input type="email" value={account.email} readOnly disabled />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label-sm">Phone</label>
                  <div className="input-icon">
                    <FiPhone size={14} />
                    <input
                      type="text"
                      placeholder="+91 ..."
                      value={account.phone}
                      onChange={(e) =>
                        setAccount((p) => ({ ...p, phone: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="settings-actions">
                  <button
                    className="btn btn-primary"
                    onClick={handleSaveAccount}
                    disabled={savingAccount}
                  >
                    <FiSave size={14} className="me-1" />
                    {savingAccount ? 'Saving...' : 'Save changes'}
                  </button>
                </div>
              </div>

              <div className="settings-divider" />

              <h4 className="settings-subhead">
                <FiLock size={14} /> Change password
              </h4>
              {pwdError && <div className="alert-inline alert-danger">{pwdError}</div>}

              <div className="settings-group">
                <div className="form-field">
                  <label className="form-label-sm">Current password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={pwd.old}
                    onChange={(e) => setPwd((p) => ({ ...p, old: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label-sm">New password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={pwd.new}
                    onChange={(e) => setPwd((p) => ({ ...p, new: e.target.value }))}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label-sm">Confirm new password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={pwd.confirm}
                    onChange={(e) =>
                      setPwd((p) => ({ ...p, confirm: e.target.value }))
                    }
                  />
                </div>
                <div className="settings-actions">
                  <button
                    className="btn btn-outline-primary"
                    onClick={handleChangePassword}
                    disabled={savingPwd}
                  >
                    {savingPwd ? 'Updating...' : 'Update password'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {active === 'preferences' && (
            <div className="settings-section">
              <h3 className="settings-section-title">Preferences</h3>
              <p className="settings-section-sub">
                Theme, currency, and date formatting.
              </p>

              {/* Theme */}
              <div className="settings-group">
                <label className="form-label-sm">Theme</label>
                <div className="theme-picker">
                  {themeOptions.map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      className={`theme-option ${
                        settings.theme === value ? 'theme-option-active' : ''
                      }`}
                      onClick={() => update({ theme: value })}
                    >
                      <Icon size={16} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
                <p className="field-hint">
                  Dark theme applies to the header, sidebar, and background.
                </p>
              </div>

              <div className="settings-divider" />

              {/* Currency */}
              <div className="settings-group">
                <label className="form-label-sm">Currency</label>
                <select
                  className="form-select"
                  value={settings.currency}
                  onChange={(e) => update({ currency: e.target.value })}
                >
                  <option value="INR">₹ Indian Rupee (INR)</option>
                  <option value="USD">$ US Dollar (USD)</option>
                  <option value="EUR">€ Euro (EUR)</option>
                </select>
                <p className="field-hint">
                  Affects how amounts are displayed. No conversion is applied.
                </p>
              </div>

              <div className="settings-divider" />

              {/* Date format */}
              <div className="settings-group">
                <label className="form-label-sm">Date format</label>
                <select
                  className="form-select"
                  value={settings.dateFormat}
                  onChange={(e) => update({ dateFormat: e.target.value })}
                >
                  <option value="DD MMM YYYY">12 Oct 2026</option>
                  <option value="MM/DD/YYYY">10/12/2026</option>
                  <option value="YYYY-MM-DD">2026-10-12</option>
                </select>
              </div>
            </div>
          )}

          {active === 'notifications' && (
            <div className="settings-section">
              <h3 className="settings-section-title">Notifications</h3>
              <p className="settings-section-sub">
                Choose what you want to be notified about.
              </p>

              <div className="settings-group">
                {[
                  { key: 'dueSoon', label: 'Due soon', desc: 'Alerts before your borrowed books are due.' },
                  { key: 'overdue', label: 'Overdue', desc: 'Alerts when a book becomes overdue.' },
                  { key: 'fineIssued', label: 'Fine issued', desc: 'When a fine is issued on your account.' },
                  { key: 'wishlistAvailable', label: 'Wishlist available', desc: 'When a wishlisted book is back in stock.' },
                ].map(({ key, label, desc }) => (
                  <label key={key} className="toggle-row">
                    <div>
                      <div className="toggle-label">{label}</div>
                      <div className="toggle-desc">{desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      className="toggle-input"
                      checked={!!settings.notifications[key]}
                      onChange={(e) => setNotification(key, e.target.checked)}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {active === 'library' && (
            <div className="settings-section">
              <h3 className="settings-section-title">Library Rules</h3>
              <p className="settings-section-sub">
                Rules that apply to your borrows. Contact an admin to change.
              </p>

              <div className="rules-grid">
                <div className="rule-card">
                  <div className="rule-value">5</div>
                  <div className="rule-label">Max books you can borrow</div>
                </div>
                <div className="rule-card">
                  <div className="rule-value">14 days</div>
                  <div className="rule-label">Borrow period</div>
                </div>
                <div className="rule-card">
                  <div className="rule-value">₹10 / day</div>
                  <div className="rule-label">Fine per overdue day</div>
                </div>
                <div className="rule-card">
                  <div className="rule-value">₹500</div>
                  <div className="rule-label">Fine cap per borrow</div>
                </div>
              </div>
            </div>
          )}

          {active === 'danger' && (
            <div className="settings-section">
              <h3 className="settings-section-title">Danger Zone</h3>
              <p className="settings-section-sub">
                Irreversible actions. Be careful.
              </p>

              <div className="danger-block">
                <div>
                  <div className="danger-title">Log out of all devices</div>
                  <div className="danger-desc">
                    Ends all active sessions on other devices.
                  </div>
                </div>
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => setConfirmLogoutAll(true)}
                >
                  <FiLogOut size={14} className="me-1" /> Log out everywhere
                </button>
              </div>

              <div className="danger-block">
                <div>
                  <div className="danger-title">Deactivate my account</div>
                  <div className="danger-desc">
                    You will not be able to log in or borrow books. Borrow history is preserved.
                  </div>
                </div>
                <button
                  className="btn btn-danger"
                  onClick={() => setConfirmDeactivate(true)}
                >
                  <FiAlertTriangle size={14} className="me-1" /> Deactivate account
                </button>
              </div>

              <div className="danger-block">
                <div>
                  <div className="danger-title">Reset app preferences</div>
                  <div className="danger-desc">
                    Restores theme, currency, and notification settings to defaults.
                  </div>
                </div>
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => {
                    reset();
                    notify('Preferences reset to defaults', 'info');
                  }}
                >
                  Reset preferences
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirm: logout all */}
      <ConfirmDialog
        open={confirmLogoutAll}
        onClose={() => setConfirmLogoutAll(false)}
        onConfirm={() => {
          setConfirmLogoutAll(false);
          notify('Logged out of all other devices (mock)', 'info');
        }}
        title="Log out everywhere?"
        message="This will end all other active sessions. You will stay logged in on this device."
        confirmLabel="Log out everywhere"
        tone="warning"
      />

      {/* Confirm: deactivate */}
      <ConfirmDialog
        open={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={() => {
          setConfirmDeactivate(false);
          notify('Deactivation request sent to admin (mock)', 'info');
        }}
        title="Deactivate your account?"
        message="You will not be able to log in or borrow books. Borrow history is preserved. An admin can reactivate your account later."
        confirmLabel="Request deactivation"
        tone="danger"
      />
    </div>
  );
}