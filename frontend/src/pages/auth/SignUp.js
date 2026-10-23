import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiLock, FiAlertCircle, FiPhone } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { validateSignUp, hasErrors } from '../../utils/validators';
import { COUNTRIES, formatFullPhone } from '../../utils/phoneUtils';

export default function SignUp() {
  const { register } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    countryCode: 'IN', // Default to India
    password: '',
    confirmPassword: '',
  });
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

    const v = validateSignUp(form);
    if (hasErrors(v)) {
      setErrors(v);
      return;
    }

    setLoading(true);
    try {
      const fullPhone = formatFullPhone(form.phone, form.countryCode);
      const { user } = await register({
        name: form.name,
        email: form.email,
        phone: fullPhone, // Send +919876543210 format
        password: form.password,
      });
      notify(`Welcome, ${user.name}! Account created.`, 'success');
      navigate('/user/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Registration failed';
      setFormError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>Create account</h2>
      <p className="text-muted-sm mb-4">Sign up as a member to borrow books</p>

      {formError && (
        <div className="alert-inline alert-danger d-flex align-items-center gap-2">
          <FiAlertCircle size={16} />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <label className="form-label-sm">Full name</label>
        <div className={`input-icon ${errors.name ? 'input-icon-error' : ''}`}>
          <FiUser size={16} />
          <input
            type="text"
            value={form.name}
            onChange={setField('name')}
            placeholder="Your name"
            autoComplete="name"
          />
        </div>
        {errors.name && <div className="field-error">{errors.name}</div>}

        <label className="form-label-sm mt-3">Email</label>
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

        <label className="form-label-sm mt-3">Phone Number</label>
        <div className="d-flex gap-2">
          <select 
            className="form-select" 
            style={{ width: '120px' }}
            value={form.countryCode}
            onChange={setField('countryCode')}
          >
            {COUNTRIES.map(c => (
              <option key={c.code} value={c.code}>{c.dial} ({c.code})</option>
            ))}
          </select>
          <div className={`input-icon flex-grow-1 ${errors.phone ? 'input-icon-error' : ''}`}>
            <FiPhone size={16} />
            <input
              type="tel"
              value={form.phone}
              onChange={setField('phone')}
              placeholder="Phone number"
              autoComplete="tel"
            />
          </div>
        </div>
        {errors.phone && <div className="field-error">{errors.phone}</div>}

        <label className="form-label-sm mt-3">Password</label>
        <div className={`input-icon ${errors.password ? 'input-icon-error' : ''}`}>
          <FiLock size={16} />
          <input
            type="password"
            value={form.password}
            onChange={setField('password')}
            placeholder="At least 6 characters"
            autoComplete="new-password"
          />
        </div>
        {errors.password && <div className="field-error">{errors.password}</div>}

        <label className="form-label-sm mt-3">Confirm password</label>
        <div className={`input-icon ${errors.confirmPassword ? 'input-icon-error' : ''}`}>
          <FiLock size={16} />
          <input
            type="password"
            value={form.confirmPassword}
            onChange={setField('confirmPassword')}
            placeholder="Repeat password"
            autoComplete="new-password"
          />
        </div>
        {errors.confirmPassword && (
          <div className="field-error">{errors.confirmPassword}</div>
        )}

        <button
          type="submit"
          className="btn btn-primary w-100 mt-4"
          disabled={loading}
        >
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="text-muted-sm text-center mt-4 mb-0">
        Already have an account? <Link to="/signin">Sign in</Link>
      </p>
    </div>
  );
}