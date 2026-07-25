import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { TicketCheck, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import Button from '../components/ui/Button';
import Input, { Field } from '../components/ui/Input';
import { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { isValidEmail, required } from '../utils/validators';
import { isAdmin as isAdminRole } from '../utils/roles';

export default function LoginPage() {
  const { login, loading, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // If the user was bounced here from a specific protected page, send them
  // back there. Otherwise land admins on /dashboard and everyone else on
  // /events — the dashboard itself is admin-only now.
  const explicitFrom = location.state?.from?.pathname;
  const from = explicitFrom || (isAdmin ? '/dashboard' : '/events');

  const [form, setForm] = useState({ email: location.state?.email || '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState(null);
  const justRegistered = Boolean(location.state?.justRegistered);

  // Already signed in (e.g. a valid token from a previous session) —
  // no need to show the login form, go straight to the app.
  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  function validate() {
    const next = {};
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    if (!required(form.password)) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;
    try {
      const data = await login(form);
      const target = explicitFrom || (isAdminRole(data.role) ? '/dashboard' : '/events');
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(err.friendlyMessage || 'Invalid email or password.');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950 px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-amber-400/10 flex items-center justify-center mb-4">
            <TicketCheck className="w-6 h-6 text-amber-400" />
          </div>
          <h1 className="font-semibold text-2xl text-slate-900 dark:text-slate-100">
            {justRegistered ? 'Account created' : 'Welcome back'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            {justRegistered ? 'Sign in with your new account to continue.' : 'Sign in to manage your events'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          {serverError && <ErrorBanner message={serverError} />}

          <Field label="Email" error={errors.email} required>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="email"
                placeholder="you@example.com"
                className="pl-9"
                value={form.email}
                error={errors.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                autoComplete="email"
              />
            </div>
          </Field>

          <Field label="Password" error={errors.password} required>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="pl-9 pr-9"
                value={form.password}
                error={errors.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </Field>

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Sign in
          </Button>
        </form>

        <p className="text-center text-sm text-slate-600 dark:text-slate-400 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-amber-400 font-medium hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
