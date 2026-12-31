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
  FiSettings,
  FiTag,
  FiActivity,
  FiPlus,
  FiX,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useNotifications } from '../context/NotificationContext';
import { ConfirmDialog, EmptyState } from '../components';
import { authApi } from '../api/authApi';

const USER_TABS = [
  { key: 'account', label: 'Account', icon: FiUser },
  { key: 'preferences', label: 'Preferences', icon: FiSliders },
  { key: 'notifications', label: 'Notifications', icon: FiBell },
  { key: 'library', label: 'Library Rules', icon: FiBookOpen },
  { key: 'danger', label: 'Danger Zone', icon: FiAlertTriangle },
];

const ADMIN_TABS = [
  { key: 'account', label: 'Account', icon: FiUser },
  { key: 'preferences', label: 'Preferences', icon: FiSliders },
  { key: 'notifications', label: 'Notifications', icon: FiBell },
  { key: 'library-config', label: 'Library Config', icon: FiSettings },
  { key: 'categories', label: 'Categories', icon: FiTag },
  { key: 'audit', label: 'Audit Log', icon: FiActivity },
  { key: 'danger', label: 'Danger Zone', icon: FiAlertTriangle },
];

// Mock audit log — replace with real API later
const MOCK_AUDIT = [
  { id: 1, actor: 'Sarf', action: 'Added book', target: 'Clean Code', date: new Date(Date.now() - 3600_000).toISOString() },
  { id: 2, actor: 'Sarf', action: 'Deactivated member', target: 'Rahul Verma', date: new Date(Date.now() - 7200_000).toISOString() },
  { id: 3, actor: 'Sarf', action: 'Issued fine', target: 'Arjun Mehta · ₹110', date: new Date(Date.now() - 86400_000).toISOString() },
  { id: 4, actor: 'Priya Sharma', action: 'Promoted to admin', target: 'Priya Sharma', date: new Date(Date.now() - 100_000_000).toISOString() },
  { id: 5, actor: 'Sarf', action: 'Returned book for', target: 'Neha Gupta · Atomic Habits', date: new Date(Date.now() - 259_200_000).toISOString() },
  { id: 6, actor: 'Priya Sharma', action: 'Waived fine', target: 'Karan Kapoor · ₹40', date: new Date(Date.now() - 300_000_000).toISOString() },
  { id: 7, actor: 'Sarf', action: 'Activated member', target: 'Vikram Singh', date: new Date(Date.now() - 400_000_000).toISOString() },
  { id: 8, actor: 'Priya Sharma', action: 'Edited book', target: 'Dune · price ₹699', date: new Date(Date.now() - 500_000_000).toISOString() },
  { id: 9, actor: 'Sarf', action: 'Deleted book', target: 'Old Reference Manual', date: new Date(Date.now() - 700_000_000).toISOString() },
  { id: 10, actor: 'Priya Sharma', action: 'Issued fine', target: 'Sneha Iyer · ₹10', date: new Date(Date.now() - 900_000_000).toISOString() },
];

export default function Settings() {
  const { user, isAdmin, updateUser } = useAuth();
  const { settings, update, setNotification, reset } = useSettings();
  const { notify } = useNotifications();

  const TABS = isAdmin ? ADMIN_TABS : USER_TABS;
  const [active, setActive] = useState('account');

  // Account
  const [account, setAccount] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [pwd, setPwd] = useState({ old: '', new: '', confirm: '' });
  const [pwdError, setPwdError] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  // Library config (admin)
  const [libConfig, setLibConfig] = useState({
    libraryName: 'LibraryMS',
    borrowDays: 14,
    maxBorrows: 5,
    finePerDay: 10,
    fineCap: 500,
    timezone: 'Asia/Kolkata',
  });
  const [savingConfig, setSavingConfig] = useState(false);

  // Categories (admin)
  const [categories, setCategories] = useState([
    'Software Engineering',
    'History',
    'Self Development',
    'Fiction',
    'Computer Science',
    'Science Fiction',
  ]);
  const [newCat, setNewCat] = useState('');

  // Danger
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [confirmResetData, setConfirmResetData] = useState(false);

  const [auditActor, setAuditActor] = useState('');

  useEffect(() => {
    setAccount({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    });
  }, [user]);

  const handleSaveAccount = async () => {
    if (!account.name.trim()) return notify('Name cannot be empty', 'error');
    if (!account.phone.trim()) return notify('Phone cannot be empty', 'error');
    setSavingAccount(true);
    try {
      const updated = await authApi.updateProfile({
        name: account.name.trim(),
        phone: account.phone.trim(),
      });
      updateUser({ name: updated.name, phone: updated.phone });
      notify('Account details saved', 'success');
    } catch (err) {
      notify(err.message || 'Failed to save account details', 'error');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleChangePassword = async () => {
    setPwdError('');
    if (!pwd.old || !pwd.new || !pwd.confirm)
      return setPwdError('All password fields are required');
    if (pwd.new.length < 6)
      return setPwdError('New password must be at least 6 characters');
    if (pwd.new !== pwd.confirm)
      return setPwdError('New passwords do not match');
    setSavingPwd(true);
    try {
      await authApi.changePassword({
        oldPassword: pwd.old,
        newPassword: pwd.new,
      });
      setPwd({ old: '', new: '', confirm: '' });
      notify('Password updated', 'success');
    } catch (err) {
      setPwdError(err.message || 'Failed to update password');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    await new Promise((r) => setTimeout(r, 400));
    setSavingConfig(false);
    notify('Library configuration saved', 'success');
  };

  const handleAddCategory = () => {
    const v = newCat.trim();
    if (!v) return;
    if (categories.includes(v)) return notify('Category already exists', 'error');
    setCategories((prev) => [...prev, v]);
    setNewCat('');
    notify(`Category "${v}" added`, 'success');
  };

  const handleRemoveCategory = (c) => {
    setCategories((prev) => prev.filter((x) => x !== c));
    notify(`Category "${c}" removed`, 'info');
  };

  const themeOptions = [
    { value: 'light', label: 'Light', icon: FiSun },
    { value: 'dark', label: 'Dark', icon: FiMoon },
    { value: 'system', label: 'System', icon: FiMonitor },
  ];

  // Unique actor list for the filter dropdown
  const auditActors = Array.from(new Set(MOCK_AUDIT.map((a) => a.actor)));

  const filteredAudit = auditActor
    ? MOCK_AUDIT.filter((a) => a.actor === auditActor)
    : MOCK_AUDIT;

  return (
    <div className="page-container">
      <div className="mb-4">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle mb-0">
          {isAdmin
            ? 'Manage your account, preferences, library configuration, and admin tools.'
            : 'Manage your account, preferences, and notifications.'}
        </p>
      </div>

      {/* Horizontal tabs */}
      <div className="settings-tabs">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            className={`settings-tab ${
              active === key ? 'settings-tab-active' : ''
            } ${key === 'danger' ? 'settings-tab-danger' : ''}`}
            onClick={() => setActive(key)}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="settings-content-wrap">
        {/* ==================== ACCOUNT ==================== */}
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

        {/* ==================== PREFERENCES ==================== */}
        {active === 'preferences' && (
          <div className="settings-section">
            <h3 className="settings-section-title">Preferences</h3>
            <p className="settings-section-sub">
              Theme, currency, and date formatting.
            </p>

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
            </div>

            <div className="settings-divider" />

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

        {/* ==================== NOTIFICATIONS ==================== */}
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

        {/* ==================== LIBRARY RULES (user) ==================== */}
        {active === 'library' && !isAdmin && (
          <div className="settings-section">
            <h3 className="settings-section-title">Library Rules</h3>
            <p className="settings-section-sub">
              Rules that apply to your borrows. Contact an admin to change.
            </p>

            <div className="rules-grid">
              <div className="rule-card">
                <div className="rule-value">{libConfig.maxBorrows}</div>
                <div className="rule-label">Max books you can borrow</div>
              </div>
              <div className="rule-card">
                <div className="rule-value">{libConfig.borrowDays} days</div>
                <div className="rule-label">Borrow period</div>
              </div>
              <div className="rule-card">
                <div className="rule-value">₹{libConfig.finePerDay} / day</div>
                <div className="rule-label">Fine per overdue day</div>
              </div>
              <div className="rule-card">
                <div className="rule-value">₹{libConfig.fineCap}</div>
                <div className="rule-label">Fine cap per borrow</div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== LIBRARY CONFIG (admin) ==================== */}
        {active === 'library-config' && isAdmin && (
          <div className="settings-section">
            <h3 className="settings-section-title">Library Configuration</h3>
            <p className="settings-section-sub">
              Global settings that affect every member.
            </p>

            <div className="settings-group">
              <div className="form-field">
                <label className="form-label-sm">Library name</label>
                <input
                  className="form-control"
                  value={libConfig.libraryName}
                  onChange={(e) =>
                    setLibConfig((p) => ({ ...p, libraryName: e.target.value }))
                  }
                />
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label-sm">Borrow period (days)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={libConfig.borrowDays}
                    onChange={(e) =>
                      setLibConfig((p) => ({
                        ...p,
                        borrowDays: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label className="form-label-sm">Max borrows per member</label>
                  <input
                    type="number"
                    className="form-control"
                    value={libConfig.maxBorrows}
                    onChange={(e) =>
                      setLibConfig((p) => ({
                        ...p,
                        maxBorrows: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label className="form-label-sm">Fine per day (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={libConfig.finePerDay}
                    onChange={(e) =>
                      setLibConfig((p) => ({
                        ...p,
                        finePerDay: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label className="form-label-sm">Fine cap (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={libConfig.fineCap}
                    onChange={(e) =>
                      setLibConfig((p) => ({
                        ...p,
                        fineCap: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label-sm">Timezone</label>
                <select
                  className="form-select"
                  value={libConfig.timezone}
                  onChange={(e) =>
                    setLibConfig((p) => ({ ...p, timezone: e.target.value }))
                  }
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York (ET)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                </select>
              </div>

              <div className="settings-actions">
                <button
                  className="btn btn-primary"
                  onClick={handleSaveConfig}
                  disabled={savingConfig}
                >
                  <FiSave size={14} className="me-1" />
                  {savingConfig ? 'Saving...' : 'Save configuration'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== CATEGORIES (admin) ==================== */}
        {active === 'categories' && isAdmin && (
          <div className="settings-section">
            <h3 className="settings-section-title">Categories</h3>
            <p className="settings-section-sub">
              Manage book categories used across the catalog.
            </p>

            <div className="category-add-row">
              <input
                className="form-control"
                placeholder="New category name..."
                value={newCat}
                onChange={(e) => setNewCat(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
              />
              <button className="btn btn-primary" onClick={handleAddCategory}>
                <FiPlus size={14} className="me-1" /> Add
              </button>
            </div>

            <div className="category-chips">
              {categories.map((c) => (
                <span key={c} className="category-chip">
                  {c}
                  <button
                    className="category-chip-remove"
                    onClick={() => handleRemoveCategory(c)}
                    aria-label={`Remove ${c}`}
                  >
                    <FiX size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ==================== AUDIT LOG (admin) ==================== */}
        {active === 'audit' && isAdmin && (
          <div className="settings-section">
            <h3 className="settings-section-title">Audit Log</h3>
            <p className="settings-section-sub">
              Recent admin actions. Filter by who performed them.
            </p>

            <div className="audit-filters">
              <div className="filter-item">
                <label className="filter-label">Actor</label>
                <select
                  className="form-select form-select-sm"
                  value={auditActor}
                  onChange={(e) => setAuditActor(e.target.value)}
                >
                  <option value="">All admins</option>
                  {auditActors.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              {auditActor && (
                <button
                  className="btn-ghost"
                  onClick={() => setAuditActor('')}
                >
                  Clear filter
                </button>
              )}
            </div>

            {filteredAudit.length === 0 ? (
              <EmptyState
                title="No actions found"
                message="No audit entries for this admin."
              />
            ) : (
              <div className="table-responsive">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th style={{ width: 160 }}>Actor</th>
                      <th>Action</th>
                      <th>Target</th>
                      <th style={{ width: 200 }}>When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAudit.map((a) => (
                      <tr key={a.id}>
                        <td className="cell-name">{a.actor}</td>
                        <td className="text-muted-sm">{a.action}</td>
                        <td>{a.target}</td>
                        <td className="text-muted-sm">
                          {new Date(a.date).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ==================== DANGER ZONE ==================== */}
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

            {!isAdmin && (
              <div className="danger-block">
                <div>
                  <div className="danger-title">Deactivate my account</div>
                  <div className="danger-desc">
                    You will not be able to log in or borrow books. Borrow history
                    is preserved.
                  </div>
                </div>
                <button
                  className="btn btn-danger"
                  onClick={() => setConfirmDeactivate(true)}
                >
                  <FiAlertTriangle size={14} className="me-1" /> Deactivate account
                </button>
              </div>
            )}

            {isAdmin && (
              <div className="danger-block">
                <div>
                  <div className="danger-title">Reset demo data</div>
                  <div className="danger-desc">
                    Clears all mock books, borrows, and fines. Use carefully.
                  </div>
                </div>
                <button
                  className="btn btn-danger"
                  onClick={() => setConfirmResetData(true)}
                >
                  <FiAlertTriangle size={14} className="me-1" /> Reset data
                </button>
              </div>
            )}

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

      {/* Confirms */}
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

      <ConfirmDialog
        open={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={() => {
          setConfirmDeactivate(false);
          notify('Deactivation request sent to admin (mock)', 'info');
        }}
        title="Deactivate your account?"
        message="You will not be able to log in or borrow books. An admin can reactivate your account later."
        confirmLabel="Request deactivation"
        tone="danger"
      />

      <ConfirmDialog
        open={confirmResetData}
        onClose={() => setConfirmResetData(false)}
        onConfirm={() => {
          setConfirmResetData(false);
          notify('Demo data reset (mock)', 'info');
        }}
        title="Reset demo data?"
        message="All mock books, borrows, and fines will be cleared. This cannot be undone."
        confirmLabel="Reset everything"
        tone="danger"
      />
    </div>
  );
}