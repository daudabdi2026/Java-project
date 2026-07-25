import { useMemo, useState } from 'react';
import { Plus, Filter, Pencil, Trash2, Users as UsersIcon, ScanLine, CheckCircle2, Search, Ticket as TicketIcon } from 'lucide-react';
import Button from '../components/ui/Button';
import Input, { Field, Select } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState, { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import userService from '../services/userService';
import attendanceService from '../services/attendanceService';
import ticketService from '../services/ticketService';
import eventService from '../services/eventService';
import { initials, formatDateTime, formatCurrency } from '../utils/format';
import { roleLabel } from '../utils/roles';
import { isValidEmail, isValidFullName, required } from '../utils/validators';

const roleOptions = ['ALL', 'USER', 'ADMIN'];
const emptyForm = { fullName: '', email: '', password: '', role: 'USER' };

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [roleFilter, setRoleFilter] = useState('ALL');
  const { data: users, loading, error, setData } = useFetch(
    () => (roleFilter === 'ALL' ? userService.getAll() : userService.getByRole(roleFilter)),
    [roleFilter]
  );

 
  const [search, setSearch] = useState('');
  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return (users || []).filter((u) => {
      return (
        u.fullName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        String(u.userId).includes(q)
      );
    });
  }, [users, search]);

  // Fetched once and filtered client-side per user, since there's no
  // per-user attendance (or ticket) endpoint on the backend.
  const { data: attendance, setData: setAttendance } = useFetch(() => attendanceService.getAll(), []);
  const { data: tickets } = useFetch(() => ticketService.getAll(), []);
  const { data: events } = useFetch(() => eventService.getAll(), []);

  const eventTitleById = useMemo(() => {
    const map = {};
    (events || []).forEach((e) => (map[e.eventId] = e.title));
    return map;
  }, [events]);

  const [attendanceUser, setAttendanceUser] = useState(null);
  const userAttendance = useMemo(() => {
    if (!attendanceUser || !attendance) return [];
    return attendance
      .filter((a) => a.userId === attendanceUser.userId)
      .sort((a, b) => new Date(b.checkInTime) - new Date(a.checkInTime));
  }, [attendanceUser, attendance]);

  // Every ticket this user owns — same data shown on the admin Tickets
  // page, just pre-filtered to this one user.
  const userTickets = useMemo(() => {
    if (!attendanceUser || !tickets) return [];
    return tickets
      .filter((t) => t.userId === attendanceUser.userId)
      .sort((a, b) => (b.ticketId ?? 0) - (a.ticketId ?? 0));
  }, [attendanceUser, tickets]);

  // Tickets this user owns that are paid and not already checked in —
  // those are the only ones it makes sense to check in right now.
  const checkableTickets = useMemo(() => {
    if (!attendanceUser || !tickets) return [];
    const checkedInTicketIds = new Set(userAttendance.map((a) => a.ticketId));
    return tickets.filter(
      (t) => t.userId === attendanceUser.userId && t.status?.toUpperCase() === 'PAID' && !checkedInTicketIds.has(t.ticketId)
    );
  }, [attendanceUser, tickets, userAttendance]);

  const [checkInTicketId, setCheckInTicketId] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInError, setCheckInError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditing(u);
    setForm({ fullName: u.fullName, email: u.email, password: '', role: u.role.replace('ROLE_', '') });
    setFormErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function validate() {
    const next = {};
    if (!isValidFullName(form.fullName)) next.fullName = 'Full name must be 3–100 characters.';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    if (!editing && !required(form.password)) next.password = 'Password is required for new users.';
    if (form.password && (form.password.length < 9 || form.password.length > 20)) {
      next.password = 'Password must be 9–20 characters.';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setFormError(null);
    try {
      const payload = { ...form };
      if (editing && !payload.password) delete payload.password;
      if (editing) {
        const updated = await userService.update(editing.userId, payload);
        setData((prev) => prev.map((u) => (u.userId === updated.userId ? updated : u)));
      } else {
        const created = await userService.create(payload);
        setData((prev) => [created, ...(prev || [])]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not save this user.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await userService.remove(deleteTarget.userId);
      setData((prev) => prev.filter((u) => u.userId !== deleteTarget.userId));
      setDeleteTarget(null);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not delete this user.');
    } finally {
      setDeleting(false);
    }
  }

  function openAttendance(u) {
    setAttendanceUser(u);
    setCheckInTicketId('');
    setCheckInError(null);
  }

  async function handleCheckIn(e) {
    e.preventDefault();
    if (!checkInTicketId) return;
    setCheckingIn(true);
    setCheckInError(null);
    try {
      const created = await attendanceService.create({
        status: 'CHECKED_IN',
        userId: attendanceUser.userId,
        ticketId: Number(checkInTicketId),
      });
      setAttendance((prev) => [created, ...(prev || [])]);
      setCheckInTicketId('');
    } catch (err) {
      setCheckInError(err.friendlyMessage || 'Could not check this user in.');
    } finally {
      setCheckingIn(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search users by name, email, or ID…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
          <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="w-36 shrink-0">
            {roleOptions.map((r) => (
              <option key={r} value={r}>
                {r === 'ALL' ? 'All roles' : r}
              </option>
            ))}
          </Select>
        </div>
        <Button icon={Plus} onClick={openCreate}>
          New user
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <Spinner label="Loading users…" />
      ) : !filteredUsers || filteredUsers.length === 0 ? (
        <Card>
          <EmptyState
            icon={UsersIcon}
            title="No users found"
            message={search.trim() ? 'Try a different search term.' : 'No accounts match this filter.'}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs text-slate-600 dark:text-slate-400">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Tickets</th>
                  <th className="px-5 py-3 font-medium">Attendance</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.userId} className="border-b border-slate-200 dark:border-slate-800 last:border-0 hover:bg-slate-100/40 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-violet-400/10 text-violet-400 flex items-center justify-center text-xs font-semibold shrink-0">
                          {initials(u.fullName)}
                        </div>
                        <span className="text-slate-900 dark:text-slate-100 font-medium">{u.fullName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400">{u.email}</td>
                    <td className="px-5 py-3.5">
                      <Badge status={roleLabel(u.role).toUpperCase()} />
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => openAttendance(u)}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-amber-400 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 rounded"
                      >
                        <TicketIcon className="w-3.5 h-3.5" />
                        {(tickets || []).filter((t) => t.userId === u.userId).length} ticket
                        {(tickets || []).filter((t) => t.userId === u.userId).length === 1 ? '' : 's'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => openAttendance(u)}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-amber-400 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 rounded"
                      >
                        <ScanLine className="w-3.5 h-3.5" />
                        {(attendance || []).filter((a) => a.userId === u.userId).length} check-in
                        {(attendance || []).filter((a) => a.userId === u.userId).length === 1 ? '' : 's'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                          aria-label="Edit user"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {u.userId !== currentUser?.userId && (
                          <button
                            onClick={() => setDeleteTarget(u)}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-red-400 hover:bg-red-400/10 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                            aria-label="Delete user"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit user' : 'New user'}
        subtitle={editing ? `Editing ${editing.fullName}` : 'Provision a new account directly'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <ErrorBanner message={formError} />}
          <Field label="Full name" error={formErrors.fullName} required>
            <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </Field>
          <Field label="Email" error={formErrors.email} required>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field
            label="Password"
            error={formErrors.password}
            hint={editing ? 'Leave blank to keep the current password' : '9–20 characters'}
            required={!editing}
          >
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Field label="Role" required>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Create user'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete this user?" width="max-w-sm">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {deleteTarget?.fullName}'s account will be permanently removed.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>
            Delete user
          </Button>
        </div>
      </Modal>

      {/* Per-user tickets + attendance history + direct check-in */}
      <Modal
        open={!!attendanceUser}
        onClose={() => setAttendanceUser(null)}
        title="Tickets & attendance"
        subtitle={attendanceUser?.fullName}
        width="max-w-xl"
      >
        <div className="mb-5 pb-5 border-b border-dashed border-slate-300 dark:border-slate-700">
          <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">Tickets</h4>
          {userTickets.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500">
              {attendanceUser?.fullName} hasn't bought any tickets yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
              {userTickets.map((t) => (
                <div
                  key={t.ticketId}
                  className="flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
                >
                  <div className="flex-1 min-w-0 p-3.5">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge status={t.status} />
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">#{t.ticketId}</span>
                    </div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">{t.ticketType}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                      {eventTitleById[t.eventId] || `Event #${t.eventId}`}
                    </p>
                  </div>
                  <div className="w-[30%] shrink-0 flex items-center justify-center p-2 bg-slate-100/40 dark:bg-slate-800/40 border-l-2 border-dashed border-slate-300 dark:border-slate-700">
                    <span className="font-mono font-semibold text-xs text-amber-400">
                      {formatCurrency(t.price)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mb-5 pb-5 border-b border-dashed border-slate-300 dark:border-slate-700">
          <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">Check in with a paid ticket</h4>
          {checkInError && <ErrorBanner message={checkInError} />}
          {checkableTickets.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500">
              No paid tickets available to check in right now.
            </p>
          ) : (
            <form onSubmit={handleCheckIn} className="flex gap-2 mt-2">
              <Select
                value={checkInTicketId}
                onChange={(e) => setCheckInTicketId(e.target.value)}
                className="flex-1"
              >
                <option value="">Select a ticket…</option>
                {checkableTickets.map((t) => (
                  <option key={t.ticketId} value={t.ticketId}>
                    #{t.ticketId} · {t.ticketType}
                  </option>
                ))}
              </Select>
              <Button type="submit" icon={ScanLine} loading={checkingIn} disabled={!checkInTicketId}>
                Check in
              </Button>
            </form>
          )}
        </div>

        {userAttendance.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No check-ins yet"
            message={`${attendanceUser?.fullName} hasn't checked in to any events.`}
          />
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {userAttendance.map((a) => (
              <div
                key={a.attendanceId}
                className="flex items-center justify-between rounded-lg px-3.5 py-2.5 bg-slate-100/40 dark:bg-slate-800/40"
              >
                <div className="flex items-center gap-2.5">
                  <Badge status={a.status} />
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400">Ticket #{a.ticketId}</span>
                </div>
                <span className="text-xs text-slate-600 dark:text-slate-400">{formatDateTime(a.checkInTime)}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
