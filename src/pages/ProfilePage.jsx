import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input, { Field } from '../components/ui/Input';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import userService from '../services/userService';
import { initials } from '../utils/format';
import { roleLabel } from '../utils/roles';
import { isValidEmail, isValidFullName } from '../utils/validators';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { data: profile, loading, error } = useFetch(() => userService.getById(user.userId), [user.userId]);

  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({ fullName: profile.fullName, email: profile.email, password: '' });
    }
  }, [profile]);

  function validate() {
    const next = {};
    if (!isValidFullName(form.fullName)) next.fullName = 'Full name must be 3–100 characters.';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    if (form.password && (form.password.length < 9 || form.password.length > 20)) {
      next.password = 'Password must be 9–20 characters.';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaved(false);
    if (!validate()) return;
    setSaving(true);
    setSaveError(null);
    try {
      const payload = { fullName: form.fullName, email: form.email, role: profile.role };
      if (form.password) payload.password = form.password;
      const updated = await userService.update(user.userId, payload);
      setUser((prev) => ({ ...prev, fullName: updated.fullName, email: updated.email }));
      localStorage.setItem(
        'authUser',
        JSON.stringify({ ...JSON.parse(localStorage.getItem('authUser') || '{}'), fullName: updated.fullName, email: updated.email })
      );
      setSaved(true);
      setForm((f) => ({ ...f, password: '' }));
    } catch (err) {
      setSaveError(err.friendlyMessage || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner label="Loading profile…" />;

  return (
    <div className="max-w-lg space-y-6">
      <Card className="p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-full bg-violet-400/10 text-violet-400 flex items-center justify-center text-lg font-semibold">
            {initials(profile?.fullName)}
          </div>
          <div>
            <h2 className="font-semibold text-lg text-slate-900 dark:text-slate-100">{profile?.fullName}</h2>
            <div className="mt-1">
              <Badge status={roleLabel(profile?.role).toUpperCase()} />
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          {saveError && <ErrorBanner message={saveError} />}
          {saved && (
            <div className="rounded-lg bg-emerald-400/10 text-emerald-400 text-sm px-4 py-2.5">
              Profile updated successfully.
            </div>
          )}
          <Field label="Full name" error={formErrors.fullName} required>
            <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </Field>
          <Field label="Email" error={formErrors.email} required>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="New password" error={formErrors.password} hint="Leave blank to keep your current password">
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Button type="submit" icon={Save} loading={saving} className="w-full">
            Save changes
          </Button>
        </form>
      </Card>
    </div>
  );
}
