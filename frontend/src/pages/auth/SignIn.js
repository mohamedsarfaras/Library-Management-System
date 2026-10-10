import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiMail, FiLock, FiAlertCircle } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { validateSignIn, hasErrors } from '../../utils/validators';

export default function SignIn() {
  const { login } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const setField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const v = validateSignIn(form);
    if (hasErrors(v)) {
      setErrors(v);
      return;
    }

    setLoading(true);
    try {
      const { user } = await login(form.email, form.password);
      notify(`Welcome back, ${user.name}!`, 'success');

      // Redirect back to intended page if the guard bounced them here
      const from = location.state?.from?.pathname;
      const fallback = user.role === 'ADMIN' ? '/admin/dashboard' : '/user/dashboard';
      navigate(from || fallback, { replace: true });
    } catch (err) {
      setFormError(err.message || 'Sign in failed');
      notify(err.message || 'Sign in failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>Welcome back</h2>
      <p className="text-muted-sm mb-4">Sign in to continue</p>

      {formError && (
        <div className="alert-inline alert-danger d-flex align-items-center gap-2">
          <FiAlertCircle size={16} />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <label className="form-label-sm">Email</label>
        <div className={`input-icon ${errors.email ? 'input-icon-error' : ''}`}>
          <FiMail size={16} />
          <input
            type="email"
            value={form.email}
            onChange={setField('email')}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </div>
        {errors.email && <div className="field-error">{errors.email}</div>}

        <label className="form-label-sm mt-3">Password</label>
        <div className={`input-icon ${errors.password ? 'input-icon-error' : ''}`}>
          <FiLock size={16} />
          <input
            type="password"
            value={form.password}
            onChange={setField('password')}
            placeholder="••••••"
            autoComplete="current-password"
          />
        </div>
        {errors.password && <div className="field-error">{errors.password}</div>}

        <div className="d-flex justify-content-end mt-2">
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => notify('Password reset coming soon', 'info')}
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          className="btn btn-primary w-100 mt-3"
          disabled={loading}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="auth-hint">
        <div><strong>Admin:</strong> sarf@test.com / test123</div>
        <div><strong>User:</strong> user@test.com / user123</div>
      </div>

      <p className="text-muted-sm text-center mt-4 mb-0">
        No account? <Link to="/signup">Sign up</Link>
      </p>
    </div>
  );
}