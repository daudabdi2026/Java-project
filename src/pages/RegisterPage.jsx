import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TicketCheck, Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import Button from '../components/ui/Button';
import Input, { Field } from '../components/ui/Input';
import { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { isValidEmail, isValidFullName, isValidPassword } from '../utils/validators';

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState(null);

  function validate() {
    const next = {};
    if (!isValidFullName(form.fullName)) next.fullName = 'Full name must be 3–100 characters.';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    if (!isValidPassword(form.password)) next.password = 'Password must be 9–20 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;
    try {
      await register(form);
      // Account created but not logged in — send them to the login page
      // with their email prefilled so they only need to type the password.
      navigate('/login', { replace: true, state: { email: form.email, justRegistered: true } });
    } catch (err) {
      setServerError(err.friendlyMessage || 'Could not create your account.');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-amber-400/10 flex items-center justify-center mb-4">
            <TicketCheck className="w-6 h-6 text-amber-400" />
          </div>
          <h1 className="font-semibold text-2xl text-slate-900 dark:text-slate-100">Create your account</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">Start booking and managing events</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          {serverError && <ErrorBanner message={serverError} />}

          <Field label="Full name" error={errors.fullName} required>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Amina Ali"
                className="pl-9"
                value={form.fullName}
                error={errors.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                autoComplete="name"
              />
            </div>
          </Field>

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

          <Field label="Password" error={errors.password} hint="9–20 characters" required>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="pl-9 pr-9"
                value={form.password}
                error={errors.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="new-password"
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
            Create account
          </Button>
        </form>

        <p className="text-center text-sm text-slate-600 dark:text-slate-400 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-amber-400 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
