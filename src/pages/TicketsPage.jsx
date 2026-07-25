import { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, Filter, Trash2, ScanLine, CreditCard, Search } from 'lucide-react';
import Button from '../components/ui/Button';
import Input, { Field, Select } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState, { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import ticketService from '../services/ticketService';
import eventService from '../services/eventService';
import userService from '../services/userService';
import paymentService from '../services/paymentService';
import ticketTierService from '../services/ticketTierService';
import { formatCurrency } from '../utils/format';
import { required } from '../utils/validators';

const statusOptions = ['ALL', 'UNPAID', 'PAID', 'CANCELLED'];
const paymentMethods = ['CARD', 'CASH', 'Evc-plus'];

// Admins provision a ticket "shell" for an existing tier (createTicket).
// Everyone else uses the one-step purchase (buyTicket) instead. Neither
// path sends ticketType/price directly anymore -- the backend now derives
// both from whichever TicketTier (tierId) is picked.
const adminEmptyForm = { eventId: '', tierId: '', status: 'UNPAID', userId: '' };
const userEmptyForm = { eventId: '', tierId: '', paymentMethod: 'CARD' };

export default function TicketsPage() {
  const { isAdmin } = useAuth();
  const [scope, setScope] = useState(isAdmin ? 'all' : 'mine');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: tickets, loading, error, setData } = useFetch(() => {
    if (scope === 'mine') return ticketService.getMy();
    if (statusFilter !== 'ALL') return ticketService.getByStatus(statusFilter);
    return ticketService.getAll();
  }, [scope, statusFilter]);

  // Everyone needs the events list (to create a ticket for one); only
  // admins need the full user list (to issue a ticket on someone's behalf).
  const { data: events } = useFetch(() => eventService.getAll(), []);
  const { data: users } = useFetch(() => (isAdmin ? userService.getAll() : Promise.resolve([])), [isAdmin]);

  const eventTitleById = useMemo(() => {
    const map = {};
    (events || []).forEach((e) => (map[e.eventId] = e.title));
    return map;
  }, [events]);

  // Instant client-side search across the already-loaded tickets — matches
  // ticket id, type, status, or the linked event's title.
  const [search, setSearch] = useState('');
  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tickets;
    return (tickets || []).filter((t) => {
      const eventTitle = eventTitleById[t.eventId] || '';
      return (
        String(t.ticketId).includes(q) ||
        t.ticketType?.toLowerCase().includes(q) ||
        t.status?.toLowerCase().includes(q) ||
        eventTitle.toLowerCase().includes(q)
      );
    });
  }, [tickets, search, eventTitleById]);

  const [detailTicket, setDetailTicket] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(isAdmin ? adminEmptyForm : userEmptyForm);
  // Real tiers (with type/price/availability) for whichever event is
  // selected in the create form -- the backend now only accepts a tierId,
  // not a free-text ticketType/price.
  const { data: tiers } = useFetch(
    () => (form.eventId ? ticketTierService.getByEvent(form.eventId) : Promise.resolve([])),
    [form.eventId]
  );
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [validateResult, setValidateResult] = useState(null);
  const [validating, setValidating] = useState(false);

  // "Pay now" flow for an UNPAID ticket — available to admins (any ticket)
  // and to regular users for their own ticket (card payment only).
  const [payMethod, setPayMethod] = useState('CARD');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);
  const [paidResult, setPaidResult] = useState(null);

  function openCreate() {
    setForm(isAdmin ? adminEmptyForm : userEmptyForm);
    setFormErrors({});
    setFormError(null);
    setCreateOpen(true);
  }

  // Whenever the chosen event changes, the previously selected tier (if
  // any) belonged to a different event -- clear it so we never submit a
  // tierId that doesn't match the eventId.
  function handleEventChange(eventId) {
    setForm((f) => ({ ...f, eventId, tierId: '' }));
  }

  function validate() {
    const next = {};
    if (!required(String(form.eventId))) next.eventId = 'Select an event.';
    if (!required(String(form.tierId))) next.tierId = 'Select a ticket tier.';
    if (isAdmin && !required(String(form.userId))) next.userId = 'Select a user.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setFormError(null);
    try {
      const created = isAdmin
        ? // Admin: provision a ticket shell for an existing tier, for any user.
          await ticketService.create({
            tierId: Number(form.tierId),
            status: form.status,
            userId: Number(form.userId),
            eventId: Number(form.eventId),
          })
        : // Everyone else: one-step self-service purchase — the server
          // creates the ticket (PAID, with QR code) and payment together.
          // Only tierId + paymentMethod are sent; the server looks up the
          // event/type/price from the tier itself.
          await ticketService.buy({
            tierId: Number(form.tierId),
            paymentMethod: form.paymentMethod,
          });
      setData((prev) => [created, ...(prev || [])]);
      setCreateOpen(false);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not create the ticket.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await ticketService.remove(deleteTarget.ticketId);
      setData((prev) => prev.filter((t) => t.ticketId !== deleteTarget.ticketId));
      setDeleteTarget(null);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not delete the ticket.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleValidate(ticket) {
    setValidating(true);
    setValidateResult(null);
    try {
      const result = await ticketService.validateByQr(ticket.qrCode);
      setValidateResult({ ok: true, message: `Valid ticket — status: ${result.status}` });
    } catch (err) {
      setValidateResult({ ok: false, message: err.friendlyMessage || 'This ticket is not valid.' });
    } finally {
      setValidating(false);
    }
  }

  async function handlePay(ticket) {
    setPaying(true);
    setPayError(null);
    try {
      // Record the Payment, then flip the ticket's own status to PAID.
      // This whole flow is admin-only now (see canManage) since the
      // backend's PUT /tickets/{id} is @PreAuthorize("hasRole('ADMIN')").
      const method = payMethod;
      await paymentService.create({
        amount: ticket.price,
        paymentMethod: method,
        status: 'PAID',
        userId: ticket.userId,
        ticketId: ticket.ticketId,
      });
      const result = await ticketService.update(ticket.ticketId, {
        qrCode: ticket.qrCode,
        status: 'PAID',
      });
      setData((prev) => prev.map((t) => (t.ticketId === result.ticketId ? { ...t, ...result } : t)));
      setPaidResult(result);
    } catch (err) {
      setPayError(err.friendlyMessage || 'Payment failed.');
    } finally {
      setPaying(false);
    }
  }

  const canManage = () => isAdmin;

  
  const createLabel = isAdmin ? 'New ticket' : 'Buy ticket';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search tickets by type, status, event, or ID…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isAdmin && (
            <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1 text-sm">
              {['all', 'mine'].map((s) => (
                <button
                  key={s}
                  onClick={() => setScope(s)}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                    scope === s ? 'bg-amber-400 text-[#171a24]' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {s === 'all' ? 'All tickets' : 'My tickets'}
                </button>
              ))}
            </div>
          )}
          {scope === 'all' && (
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40">
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {s === 'ALL' ? 'All statuses' : s}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
        <Button icon={Plus} onClick={openCreate}>
          {createLabel}
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <Spinner label="Loading tickets…" />
      ) : !filteredTickets || filteredTickets.length === 0 ? (
        <Card>
          <EmptyState
            title="No tickets found"
            message={
              search.trim()
                ? 'Try a different search term.'
                : scope === 'mine'
                ? "You haven't bought any tickets yet."
                : 'No tickets match this filter.'
            }
            action={
              <Button icon={Plus} onClick={openCreate}>
                {createLabel}
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto" hover={false}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <th className="px-5 py-3 font-medium">ID</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Event</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Price</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map((t) => (
                <tr
                  key={t.ticketId}
                  onClick={() => {
                    setDetailTicket(t);
                    setPaidResult(null);
                    setPayError(null);
                    setValidateResult(null);
                  }}
                  className="border-b border-slate-100 dark:border-slate-800/60 last:border-0 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-5 py-3 font-mono text-xs text-slate-400 dark:text-slate-500">
                    #{t.ticketId}
                  </td>
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-slate-100">
                    {t.ticketType}
                  </td>
                  <td className="px-5 py-3 text-slate-600 dark:text-slate-400 truncate max-w-xs">
                    {eventTitleById[t.eventId] || `Event #${t.eventId}`}
                  </td>
                  <td className="px-5 py-3">
                    <Badge status={t.status} />
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-amber-400">
                    {formatCurrency(t.price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Ticket detail modal */}
      <Modal
        open={!!detailTicket}
        onClose={() => {
          setDetailTicket(null);
          setValidateResult(null);
          setPaidResult(null);
          setPayError(null);
        }}
        title={`Ticket #${detailTicket?.ticketId ?? ''}`}
        subtitle={eventTitleById[detailTicket?.eventId] || `Event #${detailTicket?.eventId}`}
      >
        {detailTicket && (
          <div className="flex flex-col items-center text-center">
            {(paidResult || detailTicket.status?.toUpperCase() !== 'UNPAID') && (
              <div className="p-4 bg-white rounded-xl mb-4">
                <QRCodeSVG value={paidResult?.qrCode || detailTicket.qrCode || 'no-code'} size={160} />
              </div>
            )}
            {(paidResult?.qrCode || detailTicket.qrCode) && (
              <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400 break-all px-2">
                {paidResult?.qrCode || detailTicket.qrCode}
              </p>
            )}
            <div className="flex items-center gap-2 mt-3">
              <Badge status={paidResult?.status || detailTicket.status} />
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{detailTicket.ticketType}</span>
              <span className="text-sm text-amber-400 font-mono">
                {formatCurrency(detailTicket.price)}
              </span>
            </div>

            {validateResult && (
              <div
                className={`w-full mt-4 rounded-lg px-4 py-2.5 text-sm ${
                  validateResult.ok
                    ? 'bg-emerald-400/10 text-emerald-400'
                    : 'bg-red-400/10 text-red-400'
                }`}
              >
                {validateResult.message}
              </div>
            )}

            
            {!paidResult && detailTicket.status?.toUpperCase() === 'UNPAID' && canManage() && (
              <div className="w-full mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                {payError && <ErrorBanner message={payError} />}
                <div className="flex gap-2 mt-2">
                  <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="flex-1">
                    {paymentMethods.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </Select>
                  <Button icon={CreditCard} loading={paying} onClick={() => handlePay(detailTicket)}>
                    Pay now
                  </Button>
                </div>
              </div>
            )}

            <div className="flex gap-2 mt-6 w-full">
              <Button
                variant="secondary"
                icon={ScanLine}
                loading={validating}
                className="flex-1"
                onClick={() => handleValidate(detailTicket)}
              >
                Validate
              </Button>
              {canManage() && (
                <Button
                  variant="danger"
                  icon={Trash2}
                  onClick={() => {
                    setDeleteTarget(detailTicket);
                    setDetailTicket(null);
                  }}
                >
                  Delete
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create ticket modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={createLabel}
        subtitle={isAdmin ? 'Issue a ticket on behalf of any user' : "Pick a tier — you'll be charged immediately"}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && <ErrorBanner message={formError} />}
          <Field label="Event" error={formErrors.eventId} required>
            <Select
              value={form.eventId}
              onChange={(e) => handleEventChange(e.target.value)}
            >
              <option value="">Select an event…</option>
              {(events || []).map((ev) => (
                <option key={ev.eventId} value={ev.eventId}>
                  {ev.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Ticket tier"
            error={formErrors.tierId}
            required
            hint={form.eventId && tiers && tiers.length === 0 ? 'This event has no ticket tiers yet.' : undefined}
          >
            <Select
              value={form.tierId}
              onChange={(e) => setForm({ ...form, tierId: e.target.value })}
              disabled={!form.eventId}
            >
              <option value="">{form.eventId ? 'Select a tier…' : 'Pick an event first'}</option>
              {(tiers || []).map((t) => (
                <option key={t.tierId} value={t.tierId} disabled={t.available <= 0}>
                  {t.tierName} · {formatCurrency(t.price)}
                  {t.available <= 0 ? ' (sold out)' : ` · ${t.available} left`}
                </option>
              ))}
            </Select>
          </Field>
          {isAdmin && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Status" required>
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="UNPAID">Unpaid</option>
                  <option value="PAID">Paid</option>
                  <option value="CANCELLED">Cancelled</option>
                </Select>
              </Field>
              <Field label="User" error={formErrors.userId} required>
                <Select value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}>
                  <option value="">Select a user…</option>
                  {(users || []).map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.fullName}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          )}
          {!isAdmin && (
            <div className="grid grid-cols-2 gap-4">
              
              <Field label="Status" required>
                <Select value="PAID" disabled>
                  <option value="PAID">Paid</option>
                </Select>
              </Field>
              <Field label="Payment method" required>
                <Select
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                >
                  {paymentMethods.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {createLabel}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete this ticket?" width="max-w-sm">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Ticket #{deleteTarget?.ticketId} will be permanently removed. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>
            Delete ticket
          </Button>
        </div>
      </Modal>
    </div>
  );
}
