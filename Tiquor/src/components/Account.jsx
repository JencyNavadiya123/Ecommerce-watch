import { useEffect, useState } from 'react';
import { Lock, Mail, User as UserIcon, UserPlus, Phone, LogOut, ShieldCheck, Gem, Star, Eye, EyeOff, Check, Crown } from 'lucide-react';
import { SITE } from '../config/site';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { SHOP_PATH, ADMIN_PATH, ORDERS_PATH } from '../utils/hash';
import LiveDial from './about/LiveDial';

const TRUST = [
  { icon: ShieldCheck, title: 'Authorized timepieces', text: 'Every watch assured from the house.' },
  { icon: Gem, title: 'Insured delivery', text: 'For a truly secure & delightful experience.' },
  { icon: Star, title: 'The finest craft', text: 'Precise precision and unmatched collection.' },
];

// Render a title with its last word highlighted in gold, as in the reference.
const goldLast = (text) => {
  const parts = text.split(' ');
  const last = parts.pop();
  return (
    <>
      {parts.length ? `${parts.join(' ')} ` : ''}
      <span className="auth-gold">{last}</span>
    </>
  );
};

// Login + register page, styled on the store's navy "bh" hero as a split
// screen: a live watch dial and brand panel on the left, the form on the right.
function Account() {
  const { user, loading, login, register, logout, isAdmin } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot' | 'reset'
  const [form, setForm] = useState({ identifier: '', fullName: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => { window.scrollTo({ top: 0 }); }, []);

  const update = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  // Lightweight client-side validation. Drives the field outline colours and the
  // submit button's enabled state; the server still validates authoritatively.
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const nameOk = form.fullName.trim().length >= 2;
  const emailOk = emailRe.test(form.email.trim());
  const idOk = form.identifier.trim().length > 0; // login accepts email OR username
  const pwOk = form.password.length >= 6;
  // '' (untouched) | ' is-valid' | ' is-invalid' — appended to .auth-input.
  const cls = (hasValue, ok) => (!hasValue ? '' : ok ? ' is-valid' : ' is-invalid');

  const submit = async (event) => {
    event.preventDefault();
    // Guard against submits from keyboard when the form is incomplete.
    const ok = mode === 'login'
      ? form.identifier.trim().length > 0 && form.password.length >= 6
      : form.fullName.trim().length >= 2 && emailRe.test(form.email.trim()) && form.password.length >= 6;
    if (!ok) {
      setError(mode === 'login'
        ? 'Enter your email/username and a password of at least 6 characters.'
        : 'Enter your name, a valid email, and a password of at least 6 characters.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      let who;
      if (mode === 'login') {
        who = await login(form.identifier.trim(), form.password);
      } else {
        who = await register({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
        });
      }
      // Admins go to the control panel; customers go into the store.
      window.location.hash = who?.role === 'admin' ? ADMIN_PATH : SHOP_PATH;
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const requestPasswordReset = async (event) => {
    event.preventDefault();
    const email = recoveryEmail.trim();
    if (!emailRe.test(email)) {
      setError('Enter a valid email address.');
      return;
    }

    setError('');
    setNotice('');
    setBusy(true);
    try {
      const result = await api.post('/auth/forgot-password', { email });
      if (result.resetToken) {
        setResetToken(result.resetToken);
        setMode('reset');
        setNotice('Reset request created. Choose a new password to continue.');
      } else {
        setNotice('If this email belongs to an account, contact the store administrator for a reset token. Email delivery is not configured.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const completePasswordReset = async (event) => {
    event.preventDefault();
    if (!resetToken.trim() || newPassword.length < 6) {
      setError('Enter your reset token and a password of at least 6 characters.');
      return;
    }

    setError('');
    setNotice('');
    setBusy(true);
    try {
      const result = await api.post('/auth/reset-password', {
        token: resetToken.trim(),
        password: newPassword,
      });
      setForm((current) => ({ ...current, identifier: recoveryEmail.trim(), password: '' }));
      setNewPassword('');
      setResetToken('');
      setShowPassword(false);
      setMode('login');
      setNotice(result.message || 'Password has been reset. You can now log in.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // The decorative left panel, shared by every state.
  const aside = (title, lede) => (
    <aside className="auth-aside" aria-hidden="true">
      <span className="bh-watermark">{SITE.name.split(' ')[0]}</span>
      <div className="auth-aside-top">
        <p className="auth-brand"><Crown size={20} strokeWidth={1.6} aria-hidden="true" /><span className="eyebrow">{SITE.name}</span></p>
        <h2 className="auth-aside-title">{title}</h2>
        <p className="auth-aside-lede">{lede}</p>
      </div>
      <div className="auth-dial"><LiveDial caption="Your time, on our dial" /></div>
      <ul className="auth-trust">
        {TRUST.map(({ icon: Icon, title: t, text }) => (
          <li key={t}>
            <span className="auth-trust-badge"><Icon size={16} strokeWidth={1.6} /></span>
            <span><strong>{t}</strong>{text}</span>
          </li>
        ))}
      </ul>
    </aside>
  );

  // API not configured — explain rather than show a form that can't work.
  if (!api.enabled) {
    return (
      <section className="bh auth-page" aria-labelledby="auth-title">
        <div className="auth-shell">
          {aside('Timeless by design', SITE.tagline)}
          <div className="auth-card">
            <p className="eyebrow">{SITE.name}</p>
            <h1 id="auth-title">Accounts are offline</h1>
            <p className="auth-lede">Set <code>VITE_API_URL</code> in <code>.env</code> and start the API to enable sign in.</p>
          </div>
        </div>
      </section>
    );
  }

  // Already signed in — show a small account summary instead of the form.
  if (!loading && user) {
    return (
      <section className="bh auth-page" aria-labelledby="auth-title">
        <div className="auth-shell">
          {aside('Welcome back', 'Your orders, wishlist and private offers, all in one place.')}
          <div className="auth-card">
            <p className="eyebrow">Signed in</p>
            <h1 id="auth-title">Welcome, {user.fullName}</h1>
            <p className="auth-lede">
              {isAdmin ? 'You have administrator access.' : 'You are signed in to your account.'}
            </p>
            <dl className="auth-meta">
              <div><dt>Email</dt><dd>{user.email}</dd></div>
              {user.username && <div><dt>Username</dt><dd>{user.username}</dd></div>}
              <div><dt>Role</dt><dd className="auth-role">{user.role}</dd></div>
            </dl>
            <div className="auth-actions">
              <a className="gold-button" href={isAdmin ? ADMIN_PATH : SHOP_PATH}><span>{isAdmin ? 'Open admin panel' : 'Continue shopping'}</span><b aria-hidden="true">→</b></a>
              {!isAdmin && <a className="auth-link" href={ORDERS_PATH}>My orders</a>}
              <button className="auth-link" type="button" onClick={logout}>
                <LogOut size={15} strokeWidth={1.6} /> Sign out
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const isLogin = mode === 'login';
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';
  const isRecovery = isForgot || isReset;
  const title = isLogin ? 'Sign in' : isRegister ? 'Create account' : isForgot ? 'Forgot password' : 'Reset password';
  const clearRecovery = () => {
    setMode('login');
    setError('');
    setNotice('');
  };

  return (
    <section className="bh auth-page" aria-labelledby="auth-title">
      <div className="auth-shell">
        {aside(
          isLogin || isForgot || isReset ? 'Step inside the house' : 'Begin your collection',
          SITE.tagline
        )}

        <div className="auth-card">
          <p className="eyebrow auth-rule">{isRecovery ? 'Account recovery' : isLogin ? 'Account' : 'New account'}</p>
          <h1 id="auth-title">{goldLast(title)}</h1>
          <p className="auth-lede">
            {isLogin
              ? 'Access your orders, wishlist and the inner circle.'
              : isRegister
                ? 'Save your wishlist and track every order.'
                : isForgot
                  ? 'Enter the email address associated with your account.'
                  : 'Use your reset token to choose a new password.'}
          </p>

          {isRecovery ? (
            <form
              className="auth-form"
              onSubmit={isForgot ? requestPasswordReset : completePasswordReset}
              noValidate
            >
              {isForgot ? (
                <label className="auth-field">
                  <span><Mail size={13} strokeWidth={1.9} />Email</span>
                  <div className={`auth-input${cls(recoveryEmail.length > 0, emailRe.test(recoveryEmail.trim()))}`}>
                    <Mail size={16} strokeWidth={1.6} />
                    <input
                      type="email"
                      value={recoveryEmail}
                      onChange={(event) => setRecoveryEmail(event.target.value)}
                      autoComplete="email"
                      required
                      placeholder="you@email.com"
                    />
                  </div>
                </label>
              ) : (
                <>
                  <label className="auth-field">
                    <span><Lock size={13} strokeWidth={1.9} />Reset token</span>
                    <div className={`auth-input${cls(resetToken.length > 0, resetToken.trim().length > 0)}`}>
                      <Lock size={16} strokeWidth={1.6} />
                      <input
                        value={resetToken}
                        onChange={(event) => setResetToken(event.target.value)}
                        autoComplete="one-time-code"
                        required
                        placeholder="Paste your reset token"
                      />
                    </div>
                  </label>
                  <label className="auth-field">
                    <span><Lock size={13} strokeWidth={1.9} />New password</span>
                    <div className={`auth-input${cls(newPassword.length > 0, newPassword.length >= 6)}`}>
                      <Lock size={16} strokeWidth={1.6} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        autoComplete="new-password"
                        required
                        minLength={6}
                        placeholder="At least 6 characters"
                      />
                      <button
                        type="button"
                        className="auth-eye"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((shown) => !shown)}
                      >
                        <span className="auth-eye-tip" aria-hidden="true">{showPassword ? 'Hide Password' : 'Show Password'}</span>
                        {showPassword ? <EyeOff size={16} strokeWidth={1.7} /> : <Eye size={16} strokeWidth={1.7} />}
                      </button>
                    </div>
                    {newPassword.length > 0 && newPassword.length < 6 && (
                      <small className="auth-hint">Use at least 6 characters.</small>
                    )}
                  </label>
                </>
              )}

              {error && <p className="auth-error" role="alert">{error}</p>}
              {notice && <p className="auth-notice" role="status">{notice}</p>}

              <button className="gold-button auth-submit" type="submit" disabled={busy}>
                <span>{busy ? 'Please wait…' : isForgot ? 'Send reset request' : 'Reset password'}</span>
                <b aria-hidden="true">→</b>
              </button>
            </form>
          ) : (
            <>
              <div className="auth-tabs" role="tablist" aria-label="Sign in or register" data-mode={mode}>
                <span className="auth-tab-indicator" aria-hidden="true" />
                <button type="button" role="tab" aria-selected={isLogin} className={isLogin ? 'is-active' : ''} onClick={() => { setMode('login'); setError(''); setNotice(''); setShowPassword(false); }}><UserIcon size={15} strokeWidth={1.8} />Sign in</button>
                <button type="button" role="tab" aria-selected={isRegister} className={isRegister ? 'is-active' : ''} onClick={() => { setMode('register'); setError(''); setNotice(''); setShowPassword(false); }}><UserPlus size={15} strokeWidth={1.8} />Register</button>
              </div>

              <form className="auth-form" onSubmit={submit} noValidate>
                {isRegister && (
                  <>
                    <label className="auth-field">
                      <span><UserIcon size={13} strokeWidth={1.9} />Full name</span>
                      <div className={`auth-input${cls(form.fullName.length > 0, nameOk)}`}>
                        <UserIcon size={16} strokeWidth={1.6} />
                        <input value={form.fullName} onChange={update('fullName')} autoComplete="name" required placeholder="Your name" />
                        {form.fullName.length > 0 && nameOk && <Check className="auth-ok" size={16} strokeWidth={2} aria-hidden="true" />}
                      </div>
                    </label>
                    <label className="auth-field">
                      <span><Phone size={13} strokeWidth={1.9} />Phone <small>(optional)</small></span>
                      <div className="auth-input"><Phone size={16} strokeWidth={1.6} /><input value={form.phone} onChange={update('phone')} autoComplete="tel" placeholder="Mobile number" /></div>
                    </label>
                  </>
                )}

                {isLogin ? (
                  <label className="auth-field">
                    <span><Mail size={13} strokeWidth={1.9} />Email or username</span>
                    <div className={`auth-input${cls(form.identifier.length > 0, idOk)}`}>
                      <Mail size={16} strokeWidth={1.6} />
                      <input value={form.identifier} onChange={update('identifier')} autoComplete="username" required placeholder="you@email.com" />
                      {form.identifier.length > 0 && idOk && <Check className="auth-ok" size={16} strokeWidth={2} aria-hidden="true" />}
                    </div>
                  </label>
                ) : (
                  <label className="auth-field">
                    <span><Mail size={13} strokeWidth={1.9} />Email</span>
                    <div className={`auth-input${cls(form.email.length > 0, emailOk)}`}>
                      <Mail size={16} strokeWidth={1.6} />
                      <input type="email" value={form.email} onChange={update('email')} autoComplete="email" required placeholder="you@email.com" />
                      {form.email.length > 0 && emailOk && <Check className="auth-ok" size={16} strokeWidth={2} aria-hidden="true" />}
                    </div>
                  </label>
                )}

                <label className="auth-field">
                  <span><Lock size={13} strokeWidth={1.9} />Password</span>
                  <div className={`auth-input${cls(form.password.length > 0, pwOk)}`}>
                    <Lock size={16} strokeWidth={1.6} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={update('password')}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      required
                      minLength={6}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="auth-eye"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((s) => !s)}
                    >
                      <span className="auth-eye-tip" aria-hidden="true">{showPassword ? 'Hide Password' : 'Show Password'}</span>
                      {showPassword ? <EyeOff size={16} strokeWidth={1.7} /> : <Eye size={16} strokeWidth={1.7} />}
                    </button>
                  </div>
                  {isRegister && form.password.length > 0 && !pwOk && (
                    <small className="auth-hint">Use at least 6 characters.</small>
                  )}
                </label>

                {error && <p className="auth-error" role="alert">{error}</p>}
                {notice && <p className="auth-notice" role="status">{notice}</p>}

                <button className="gold-button auth-submit" type="submit" disabled={busy}>
                  <span>{busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}</span>
                  <b aria-hidden="true">→</b>
                </button>
              </form>

              <p className="auth-switch">
                {isLogin ? "New to the house? " : 'Already have an account? '}
                <button type="button" onClick={() => { setMode(isLogin ? 'register' : 'login'); setError(''); setNotice(''); }}>
                  {isLogin ? 'Create an account' : 'Sign in'}
                </button>
              </p>
              {isLogin && (
                <p className="auth-forgot">
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryEmail(emailRe.test(form.identifier.trim()) ? form.identifier.trim() : '');
                      setMode('forgot');
                      setError('');
                      setNotice('');
                    }}
                  >
                    Forgot password?
                  </button>
                </p>
              )}
            </>
          )}

          {isRecovery && (
            <p className="auth-switch auth-recovery-switch">
              {isForgot && (
                <button type="button" onClick={() => { setMode('reset'); setError(''); setNotice(''); }}>
                  I have a reset token
                </button>
              )}
              {isForgot && <span aria-hidden="true"> · </span>}
              <button type="button" onClick={clearRecovery}>Back to sign in</button>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default Account;
