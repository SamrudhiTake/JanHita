import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Landmark, ShieldCheck, UserPlus, LogIn, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { NAGPUR_WARDS } from '../lib/constants';
import ConfigNotice from '../components/ConfigNotice';

export default function AuthPage({ mode: initialMode = 'citizen' }) {
  const isAdminLogin = initialMode === 'admin';
  const [tab, setTab] = useState('login'); // 'login' | 'register' (citizen only)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [ward, setWard] = useState(NAGPUR_WARDS[2]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { signIn, signUp, signOut } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || (isAdminLogin ? '/admin' : '/citizen');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      if (isAdminLogin || tab === 'login') {
        const { profile } = await signIn(email.trim(), password);
        if (isAdminLogin) {
          if (profile?.role !== 'admin') {
            await signOut();
            setErrorMsg(
              'Access denied: This account is registered as a citizen, not an AMC administrator.'
            );
            setSubmitting(false);
            return;
          }
          addToast('Signed in to Municipal Admin Portal.', 'success');
          navigate(from.startsWith('/admin') ? from : '/admin', { replace: true });
        } else {
          addToast('Welcome back to CivicPulse.', 'success');
          navigate(from === '/admin/login' ? '/citizen' : from, { replace: true });
        }
      } else {
        if (fullName.trim().length < 2) {
          setErrorMsg('Please enter your full name.');
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        const data = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          ward,
          phone: phone.trim(),
        });
        if (data.session) {
          addToast('Citizen account created successfully.', 'success');
          navigate('/citizen', { replace: true });
        } else {
          addToast('Registration submitted! Check your email to confirm your account, then sign in.', 'info');
          setTab('login');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <ConfigNotice />

      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant h-16 px-gutter-md lg:px-gutter-lg flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
            <Landmark className="w-5 h-5" />
          </span>
          <div>
            <span className="font-title text-title-md text-light-primary block leading-none">CivicPulse</span>
            <span className="font-label text-label-sm text-light-secondary">
              {isAdminLogin ? 'AMC Municipal Admin Portal' : 'Amravati Citizen Portal'}
            </span>
          </div>
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-gutter-md">
        <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm">
          <div className="flex items-center gap-3 mb-gutter-md">
            <span
              className={`w-10 h-10 rounded inline-flex items-center justify-center ${
                isAdminLogin
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-secondary-container text-light-on-secondary-container'
              }`}
            >
              {isAdminLogin ? <ShieldCheck className="w-5 h-5" /> : tab === 'login' ? <LogIn className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </span>
            <div>
              <h1 className="font-headline text-headline-sm text-light-on-surface">
                {isAdminLogin
                  ? 'Municipal Admin Sign In'
                  : tab === 'login'
                  ? 'Citizen Sign In'
                  : 'Create Citizen Account'}
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {isAdminLogin
                  ? 'Authorized Amravati Municipal Corporation staff only'
                  : 'Report local issues, upvote priorities, and track resolutions'}
              </p>
            </div>
          </div>

          {!isAdminLogin && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-container-low mb-gutter-md">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg('');
                }}
                className={`py-2 rounded font-label text-label-md transition-colors ${
                  tab === 'login'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setErrorMsg('');
                }}
                className={`py-2 rounded font-label text-label-md transition-colors ${
                  tab === 'register'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-gutter-md p-3 rounded bg-light-error-container text-light-on-error-container flex items-start gap-2 font-body text-body-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            {!isAdminLogin && tab === 'register' && (
              <>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">Full Name</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Deshmukh"
                    className="rounded border-light-outline-variant text-body-md"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface">Amravati Ward</span>
                    <select
                      value={ward}
                      onChange={(e) => setWard(e.target.value)}
                      className="rounded border-light-outline-variant text-body-md"
                    >
                      {NAGPUR_WARDS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-surface">Phone (Optional)</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="rounded border-light-outline-variant text-body-md"
                    />
                  </label>
                </div>
              </>
            )}

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Email Address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isAdminLogin ? 'officer@nagpurcivic.gov.in' : 'citizen@example.com'}
                className="rounded border-light-outline-variant text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Password</span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="rounded border-light-outline-variant text-body-md"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : isAdminLogin
                ? 'Sign In to Admin Portal'
                : tab === 'login'
                ? 'Sign In to Citizen Portal'
                : 'Create Citizen Account'}
            </button>
          </form>

          <div className="mt-gutter-lg pt-gutter-md border-t border-light-outline-variant flex items-center justify-between text-body-sm">
            {isAdminLogin ? (
              <>
                <span className="text-light-on-surface-variant">Looking to report a civic issue?</span>
                <Link to="/login" className="font-label text-light-primary hover:underline">
                  Citizen Login →
                </Link>
              </>
            ) : (
              <>
                <span className="text-light-on-surface-variant">Municipal Department Officer?</span>
                <Link to="/admin/login" className="font-label text-light-secondary hover:underline">
                  Admin Login →
                </Link>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
