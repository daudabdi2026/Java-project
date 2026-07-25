import { useMemo, useState } from 'react';
import { ScanLine, Filter, Trash2, Pencil, Plus, CheckCircle2, Search } from 'lucide-react';
import Button from '../components/ui/Button';
import Input, { Field, Select } from '../components/ui/Input';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState, { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import attendanceService from '../services/attendanceService';
import ticketService from '../services/ticketService';
import eventService from '../services/eventService';
import userService from '../services/userService';
import { formatDateTime } from '../utils/format';
import { required } from '../utils/validators';

const statusOptions = ['ALL', 'CHECKED_IN'];


const formStatusOptions = ['CHECKED_IN', 'NOT_CHECKED_IN', 'ABSENT', 'CANCELLED'];

const emptyForm = { userId: '', ticketId: '', status: 'CHECKED_IN' };

export default function AttendancePage() {
  const { isAdmin } = useAuth();
  const [statusFilter, setStatusFilter] = useState('ALL');

  
  const { data: allRecords, loading, error, setData } = useFetch(
    () => {
      if (!isAdmin) return attendanceService.getMy();
      return statusFilter === 'ALL' ? attendanceService.getAll() : attendanceService.getByStatus(statusFilter);
    },
    [isAdmin, statusFilter]
  );

  const { data: tickets } = useFetch(
    () => (isAdmin ? ticketService.getAll() : ticketService.getMy()),
    [isAdmin]
  );
  const { data: events } = useFetch(() => eventService.getAll(), []);
  // Only needed for the admin-only "new attendance" form (userId picker).
  const { data: users } = useFetch(() => (isAdmin ? userService.getAll() : Promise.resolve([])), [isAdmin]);

  const ticketById = useMemo(() => {
    const map = {};
    (tickets || []).forEach((t) => (map[t.ticketId] = t));
    return map;
  }, [tickets]);
  const eventTitleById = useMemo(() => {
    const map = {};
    (events || []).forEach((e) => (map[e.eventId] = e.title));
    return map;
  }, [events]);

  const records = useMemo(() => {
    if (!allRecords) return allRecords;
    if (isAdmin) return allRecords;
    // /my already scopes to the logged-in user; still apply the status
    // filter client-side since that endpoint doesn't take one.
    return statusFilter === 'ALL' ? allRecords : allRecords.filter((a) => a.status === statusFilter);
  }, [allRecords, isAdmin, statusFilter]);

  // Instant client-side search on top of the records above — matches
  // attendance id, status, ticket id, user id, or the linked event's title.
  const [search, setSearch] = useState('');
  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return (records || []).filter((a) => {
      const ticket = ticketById[a.ticketId];
      const eventTitle = ticket ? eventTitleById[ticket.eventId] || '' : '';
      return (
        String(a.attendanceId).includes(q) ||
        a.status?.toLowerCase().includes(q) ||
        String(a.ticketId).includes(q) ||
        String(a.userId).includes(q) ||
        eventTitle.toLowerCase().includes(q)
      );
    });
  }, [records, search, ticketById, eventTitleById]);

  const [qrCode, setQrCode] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInResult, setCheckInResult] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Admin-only manual create/edit (POST /attendence, PUT /attendence/{id}).
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(record) {
    setEditing(record);
    setForm({
      userId: String(record.userId),
      ticketId: String(record.ticketId),
      status: record.status || 'CHECKED_IN',
    });
    setFormErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function validate() {
    const next = {};
    if (!required(form.userId)) next.userId = 'User is required.';
    if (!required(form.ticketId)) next.ticketId = 'Ticket is required.';
    if (!required(form.status)) next.status = 'Status is required.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        status: form.status,
        userId: Number(form.userId),
        ticketId: Number(form.ticketId),
      };
      if (editing) {
        
        const updated = await attendanceService.update(editing.attendanceId, payload);
        setData((prev) => prev.map((a) => (a.attendanceId === updated.attendanceId ? updated : a)));
      } else {
        const created = await attendanceService.create(payload);
        setData((prev) => [created, ...(prev || [])]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not save this attendance record.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckIn(e) {
    e.preventDefault();
    if (!qrCode.trim()) return;
    setCheckingIn(true);
    setCheckInResult(null);
    try {
      const result = await attendanceService.checkInByQr(qrCode.trim());
      setCheckInResult({ ok: true, message: `Checked in — attendance #${result.attendanceId}` });
      setData((prev) => [result, ...(prev || [])]);
      setQrCode('');
    } catch (err) {
      setCheckInResult({ ok: false, message: err.friendlyMessage || 'Check-in failed.' });
    } finally {
      setCheckingIn(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await attendanceService.remove(deleteTarget.attendanceId);
      setData((prev) => prev.filter((a) => a.attendanceId !== deleteTarget.attendanceId));
      setDeleteTarget(null);
    } catch (err) {
      setCheckInResult({ ok: false, message: err.friendlyMessage || 'Could not delete this record.' });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 mb-1">
          {isAdmin ? 'Door check-in' : 'Check yourself in'}
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
          {isAdmin
            ? "Scan or paste a ticket's QR code to check the attendee in."
            : "Paste your ticket's QR code (from the Tickets page) to check yourself in at the door."}
        </p>
        <form onSubmit={handleCheckIn} className="flex flex-col sm:flex-row gap-3">
          <Input
            placeholder="Paste QR code value…"
            value={qrCode}
            onChange={(e) => setQrCode(e.target.value)}
            className="flex-1 font-mono"
          />
          <Button type="submit" icon={ScanLine} loading={checkingIn}>
            Check in
          </Button>
        </form>
        {checkInResult && (
          <div
            className={`mt-3 rounded-lg px-4 py-2.5 text-sm ${
              checkInResult.ok
                ? 'bg-emerald-400/10 text-emerald-400'
                : 'bg-red-400/10 text-red-400'
            }`}
          >
            {checkInResult.message}
          </div>
        )}
      </Card>

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search attendance by event, status, user, or ID…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s === 'ALL' ? 'All statuses' : 'Checked in'}
              </option>
            ))}
          </Select>
        </div>
        {isAdmin && (
          <Button icon={Plus} onClick={openCreate} className="shrink-0">
            New attendance
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <Spinner label="Loading attendance…" />
      ) : !filteredRecords || filteredRecords.length === 0 ? (
        <Card>
          <EmptyState
            icon={CheckCircle2}
            title="No check-ins yet"
            message={
              search.trim()
                ? 'Try a different search term.'
                : isAdmin
                ? 'Attendance records will appear here as guests are checked in.'
                : "You haven't checked in to any event yet."
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs text-slate-600 dark:text-slate-400">
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Checked in at</th>
                  <th className="px-5 py-3 font-medium">Event</th>
                  {isAdmin && <th className="px-5 py-3 font-medium">User</th>}
                  <th className="px-5 py-3 font-medium">Ticket</th>
                  {isAdmin && <th className="px-5 py-3 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((a) => {
                  const ticket = ticketById[a.ticketId];
                  const eventTitle = ticket ? eventTitleById[ticket.eventId] : null;
                  return (
                    <tr key={a.attendanceId} className="border-b border-slate-200 dark:border-slate-800 last:border-0 hover:bg-slate-100/40 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400">#{a.attendanceId}</td>
                      <td className="px-5 py-3.5">
                        <Badge status={a.status} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400 text-xs">{formatDateTime(a.checkInTime)}</td>
                      <td className="px-5 py-3.5 text-slate-900 dark:text-slate-100 text-xs">{eventTitle || '—'}</td>
                      {isAdmin && (
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400">#{a.userId}</td>
                      )}
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                        #{a.ticketId}{ticket ? ` · ${ticket.ticketType}` : ''}
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEdit(a)}
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                              aria-label="Edit attendance record"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(a)}
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-red-400 hover:bg-red-400/10 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                              aria-label="Delete attendance record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create / Edit modal (admin-only: POST /attendence, PUT /attendence/{id}) */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit attendance #${editing.attendanceId}` : 'New attendance'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <ErrorBanner message={formError} />}
          <Field label="User" error={formErrors.userId} required>
            <Select
              value={form.userId}
              onChange={(e) => setForm({ ...form, userId: e.target.value })}
              disabled={!!editing}
            >
              <option value="">Select a user…</option>
              {(users || []).map((u) => (
                <option key={u.userId} value={u.userId}>
                  {u.fullName || u.email} (#{u.userId})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ticket" error={formErrors.ticketId} required>
            <Select
              value={form.ticketId}
              onChange={(e) => setForm({ ...form, ticketId: e.target.value })}
              disabled={!!editing}
            >
              <option value="">Select a ticket…</option>
              {(tickets || []).map((t) => (
                <option key={t.ticketId} value={t.ticketId}>
                  #{t.ticketId} · {t.ticketType} ({eventTitleById[t.eventId] || 'event'})
                </option>
              ))}
            </Select>
          </Field>
          {editing && (
            <p className="text-xs text-slate-400 dark:text-slate-500 -mt-2">
              The user and ticket can't be changed on an existing record — only the status is updated.
            </p>
          )}
          <Field label="Status" error={formErrors.status} required>
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {formStatusOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Create record'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete this record?" width="max-w-sm">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Attendance record #{deleteTarget?.attendanceId} will be permanently removed.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
