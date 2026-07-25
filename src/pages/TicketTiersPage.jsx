import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Layers, Ticket as TicketIcon } from 'lucide-react';
import Button from '../components/ui/Button';
import Input, { Field, Select } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import EmptyState, { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import eventService from '../services/eventService';
import ticketTierService from '../services/ticketTierService';
import { formatCurrency } from '../utils/format';
import { required, isPositiveNumber } from '../utils/validators';

// NOTE: the backend's TicketTierController wasn't fully documented in this
// project, so the create/update payload below assumes { tierName, price,
// totalSeats }. If the backend uses a different field name for the seat
// allocation (e.g. "quantity"), rename it here — it's the only place that
// needs to change.
const emptyForm = { tierName: '', price: '', totalSeats: '' };

export default function TicketTiersPage() {
  const { isAdmin } = useAuth();
  const { data: events, loading: eventsLoading, error: eventsError } = useFetch(
    () => eventService.getAll(),
    []
  );

  const [eventId, setEventId] = useState('');

  // Default to the first event once the list has loaded.
  useEffect(() => {
    if (!eventId && events?.length) {
      setEventId(String(events[0].eventId));
    }
  }, [events, eventId]);

  const {
    data: tiers,
    loading: tiersLoading,
    error: tiersError,
    setData: setTiers,
    refetch: refetchTiers,
  } = useFetch(() => (eventId ? ticketTierService.getByEvent(eventId) : Promise.resolve([])), [eventId]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const selectedEvent = events?.find((ev) => String(ev.eventId) === String(eventId));

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(tier) {
    setEditing(tier);
    setForm({
      tierName: tier.tierName || '',
      price: tier.price ?? '',
      totalSeats: tier.totalSeats ?? tier.available ?? '',
    });
    setFormErrors({});
    setFormError(null);
    setModalOpen(true);
  }

  function validate() {
    const next = {};
    if (!required(form.tierName)) next.tierName = 'Tier name is required.';
    if (!isPositiveNumber(form.price)) next.price = 'Price must be greater than 0.';
    if (!isPositiveNumber(form.totalSeats)) next.totalSeats = 'Seats must be at least 1.';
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
        tierName: form.tierName,
        price: Number(form.price),
        quantity: Number(form.totalSeats),
      };
      if (editing) {
        const updated = await ticketTierService.update(editing.tierId, payload);
        setTiers((prev) => prev.map((t) => (t.tierId === updated.tierId ? updated : t)));
      } else {
        const created = await ticketTierService.create(eventId, payload);
        setTiers((prev) => [created, ...(prev || [])]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not save the ticket tier.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await ticketTierService.remove(deleteTarget.tierId);
      setTiers((prev) => prev.filter((t) => t.tierId !== deleteTarget.tierId));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err.friendlyMessage || 'Could not delete the ticket tier.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <Field label="Event" hint="Choose the event whose tiers you want to manage">
            <Select value={eventId} onChange={(e) => setEventId(e.target.value)}>
              {!events?.length && <option value="">No events yet</option>}
              {(events || []).map((ev) => (
                <option key={ev.eventId} value={ev.eventId}>
                  {ev.title}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {isAdmin && (
          <Button icon={Plus} onClick={openCreate} disabled={!eventId}>
            New tier
          </Button>
        )}
      </div>

      {eventsError && <ErrorBanner message={eventsError} />}
      {tiersError && <ErrorBanner message={tiersError} />}

      {eventsLoading ? (
        <Spinner label="Loading events…" />
      ) : !events?.length ? (
        <Card>
          <EmptyState
            icon={Layers}
            title="No events yet"
            message="Create an event first, then come back here to set up its ticket tiers."
          />
        </Card>
      ) : tiersLoading ? (
        <Spinner label="Loading ticket tiers…" />
      ) : !tiers || tiers.length === 0 ? (
        <Card>
          <EmptyState
            icon={TicketIcon}
            title="No ticket tiers yet"
            message={
              isAdmin
                ? `Add a tier (e.g. "VIP" or "Regular") for "${selectedEvent?.title || 'this event'}".`
                : 'No ticket tiers have been set up for this event yet.'
            }
            action={
              isAdmin && (
                <Button icon={Plus} onClick={openCreate}>
                  New tier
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
                <th className="px-5 py-3 font-medium">Tier name</th>
                <th className="px-5 py-3 font-medium">Price</th>
                <th className="px-5 py-3 font-medium">Available</th>
                {isAdmin && <th className="px-5 py-3 font-medium text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier) => (
                <tr
                  key={tier.tierId}
                  className="border-b border-slate-100 dark:border-slate-800/60 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group"
                >
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-slate-100">
                    {tier.tierName}
                  </td>
                  <td className="px-5 py-3 font-mono text-amber-400">{formatCurrency(tier.price)}</td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                    {tier.available ?? '—'}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(tier)}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                          aria-label="Edit tier"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(tier)}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-red-400 hover:bg-red-400/10 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                          aria-label="Delete tier"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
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
        title={editing ? 'Edit ticket tier' : 'New ticket tier'}
        subtitle={selectedEvent?.title}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <ErrorBanner message={formError} />}
          <Field label="Tier name" error={formErrors.tierName} required hint="e.g. VIP, Regular, Early bird">
            <Input value={form.tierName} onChange={(e) => setForm({ ...form, tierName: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Price" error={formErrors.price} required>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </Field>
            <Field label="Seats" error={formErrors.totalSeats} required>
              <Input
                type="number"
                min={1}
                value={form.totalSeats}
                onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save changes' : 'Create tier'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete this tier?" width="max-w-sm">
        {deleteError && <ErrorBanner message={deleteError} />}
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-3">
          "{deleteTarget?.tierName}" will be permanently removed. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>
            Delete tier
          </Button>
        </div>
      </Modal>
    </div>
  );
}
