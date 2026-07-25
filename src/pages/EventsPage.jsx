import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, MapPin, Pencil, Trash2, Users2 } from 'lucide-react';
import Button from '../components/ui/Button';
import Input, { Field, Select } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import EmptyState, { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import eventService from '../services/eventService';
import userService from '../services/userService';
import { formatDate } from '../utils/format';
import { required, isPositiveNumber } from '../utils/validators';

const emptyForm = { title: '', location: '', eventDate: '', capacity: 50, organizerId: '' };

export default function EventsPage() {
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const { data: events, loading, error, setData } = useFetch(() => eventService.getAll(), []);

  // Single search box that filters the already-loaded events instantly,
  // by title, location, or event id — no extra network round-trip per keystroke.
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return (events || []).filter((ev) => {
      return (
        ev.title?.toLowerCase().includes(q) ||
        ev.location?.toLowerCase().includes(q) ||
        String(ev.eventId).includes(q)
      );
    });
  }, [events, search]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { data: admins } = useFetch(() => (isAdmin ? userService.getByRole('ADMIN') : Promise.resolve([])), [isAdmin]);

  const list = filtered !== null ? filtered : events;

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, organizerId: user?.userId || '' });
    setFormErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(ev) {
    setEditing(ev);
    setForm({
      title: ev.title,
      location: ev.location,
      eventDate: ev.eventDate,
      capacity: ev.capacity,
      organizerId: ev.organizerId,
    });
    setFormErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function validate() {
    const next = {};
    if (!required(form.title)) next.title = 'Title is required.';
    if (!required(form.location)) next.location = 'Location is required.';
    if (!required(form.eventDate)) next.eventDate = 'Event date is required.';
    if (!isPositiveNumber(form.capacity)) next.capacity = 'Capacity must be at least 1.';
    if (!editing && !required(String(form.organizerId))) next.organizerId = 'Organizer is required.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setFormError(null);
    try {
      const payload = { ...form, capacity: Number(form.capacity), organizerId: Number(form.organizerId) };
      if (editing) {
        const updated = await eventService.update(editing.eventId, payload);
        setData((prev) => prev.map((e) => (e.eventId === updated.eventId ? updated : e)));
      } else {
        const created = await eventService.create(payload);
        setData((prev) => [created, ...(prev || [])]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not save the event.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventService.remove(deleteTarget.eventId);
      setData((prev) => prev.filter((e) => e.eventId !== deleteTarget.eventId));
      setDeleteTarget(null);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not delete the event.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search events by title, venue, or ID…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {isAdmin && (
          <Button icon={Plus} onClick={openCreate}>
            New event
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <Spinner label="Loading events…" />
      ) : !list || list.length === 0 ? (
        <Card>
          <EmptyState
            title="No events found"
            message={filtered !== null ? 'Try a different search term.' : 'Create your first event to get started.'}
            action={
              isAdmin &&
              filtered === null && (
                <Button icon={Plus} onClick={openCreate}>
                  New event
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto" hover={false}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium">Location</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Capacity</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((ev) => (
                <tr
                  key={ev.eventId}
                  className="border-b border-slate-100 dark:border-slate-800/60 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group"
                >
                  <td className="px-5 py-3">
                    <button
                      onClick={() => navigate(`/events/${ev.eventId}`)}
                      className="text-left font-semibold text-slate-900 dark:text-slate-100 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 rounded hover:text-amber-400"
                    >
                      {ev.title}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> {ev.location}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-amber-400 whitespace-nowrap">
                    {formatDate(ev.eventDate)}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Users2 className="w-3.5 h-3.5" /> {ev.capacity}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="sm" variant="secondary" onClick={() => navigate(`/events/${ev.eventId}`)}>
                        View
                      </Button>
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => openEdit(ev)}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                            aria-label="Edit event"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(ev)}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-red-400 hover:bg-red-400/10 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                            aria-label="Delete event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Create / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit event' : 'New event'}
        subtitle={editing ? `Editing "${editing.title}"` : 'Fill in the details below'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <ErrorBanner message={formError} />}
          <Field label="Title" error={formErrors.title} required>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Location / venue" error={formErrors.location} required>
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Event date" error={formErrors.eventDate} required>
              <Input
                type="date"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              />
            </Field>
            <Field label="Capacity" error={formErrors.capacity} required>
              <Input
                type="number"
                min={1}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              />
            </Field>
          </div>
          {!editing && (
            <Field label="Organizer" error={formErrors.organizerId} required hint="Admin account that owns this event">
              <Select
                value={form.organizerId}
                onChange={(e) => setForm({ ...form, organizerId: e.target.value })}
              >
                <option value="">Select an organizer…</option>
                {(admins || []).map((a) => (
                  <option key={a.userId} value={a.userId}>
                    {a.fullName}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Create event'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete this event?" width="max-w-sm">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          "{deleteTarget?.title}" will be permanently removed. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>
            Delete event
          </Button>
        </div>
      </Modal>
    </div>
  );
}
