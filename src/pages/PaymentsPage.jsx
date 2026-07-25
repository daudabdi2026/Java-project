import { useMemo, useState } from 'react';
import { Plus, Filter, Undo2, Trash2, Search } from 'lucide-react';
import Button from '../components/ui/Button';
import Input, { Field, Select } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState, { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import paymentService from '../services/paymentService';
import ticketService from '../services/ticketService';
import { formatCurrency } from '../utils/format';
import { required } from '../utils/validators';

const statusOptions = ['ALL', 'PAID', 'REFUNDED'];
const emptyForm = { paymentMethod: 'CARD', ticketId: '' };

export default function PaymentsPage() {
  const { isAdmin, user } = useAuth();
  const [scope, setScope] = useState(isAdmin ? 'all' : 'mine');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: payments, loading, error, setData } = useFetch(() => {
    if (scope === 'mine') return paymentService.getMy();
    if (statusFilter !== 'ALL') return paymentService.getByStatus(statusFilter);
    return paymentService.getAll();
  }, [scope, statusFilter]);

  const { data: tickets } = useFetch(() => (isAdmin ? ticketService.getAll() : Promise.resolve([])), [isAdmin]);

  // Only tickets that still need to be paid should be selectable in the
  // "New payment" form — a ticket that's already PAID (or CANCELLED)
  // shouldn't show up there.
  const unpaidTickets = useMemo(() => (tickets || []).filter((t) => t.status?.toUpperCase() === 'UNPAID'), [tickets]);

  // Instant client-side search across the already-loaded payments — matches
  // payment id, ticket id, method, status, or amount.
  const [search, setSearch] = useState('');
  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return (payments || []).filter((p) => {
      return (
        String(p.paymentId).includes(q) ||
        String(p.ticketId).includes(q) ||
        p.paymentMethod?.toLowerCase().includes(q) ||
        p.status?.toLowerCase().includes(q) ||
        String(p.amount).includes(q)
      );
    });
  }, [payments, search]);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const [refundTarget, setRefundTarget] = useState(null);
  const [refunding, setRefunding] = useState(false);
  const [refundError, setRefundError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setForm(emptyForm);
    setFormErrors({});
    setFormError(null);
    setCreateOpen(true);
  }

  // The ticket the admin picked in the New Payment form -- its price and
  // owning user are what we auto-fill amount/userId from (see handleCreate).
  const selectedTicket = useMemo(
    () => unpaidTickets.find((t) => String(t.ticketId) === String(form.ticketId)) || null,
    [unpaidTickets, form.ticketId]
  );

  function validate() {
    const next = {};
    if (!required(String(form.ticketId))) next.ticketId = 'Select a ticket.';
    if (!required(form.paymentMethod)) next.paymentMethod = 'Payment method is required.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!validate()) return;
    if (!selectedTicket) {
      setFormError('Could not find the selected ticket.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const created = await paymentService.create({
        amount: selectedTicket.price,
        paymentMethod: form.paymentMethod,
        status: 'PAID',
        userId: selectedTicket.userId,
        ticketId: Number(form.ticketId),
      });
      setData((prev) => [created, ...(prev || [])]);
      setCreateOpen(false);
    } catch (err) {
      setFormError(err.friendlyMessage || 'Could not create the payment.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmRefund() {
    if (!refundTarget) return;
    setRefunding(true);
    setRefundError(null);
    try {
      const updated = await paymentService.refund(refundTarget.paymentId);
      setData((prev) => prev.map((p) => (p.paymentId === updated.paymentId ? updated : p)));
      setRefundTarget(null);
    } catch (err) {
      setRefundError(err.friendlyMessage || 'Could not refund this payment.');
    } finally {
      setRefunding(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await paymentService.remove(deleteTarget.paymentId);
      setData((prev) => prev.filter((p) => p.paymentId !== deleteTarget.paymentId));
      setDeleteTarget(null);
    } catch (err) {
      setRefundError(err.friendlyMessage || 'Could not delete this payment.');
    } finally {
      setDeleting(false);
    }
  }

  const total = useMemo(
    () => (payments || []).filter((p) => p.status?.toUpperCase() === 'PAID').reduce((s, p) => s + Number(p.amount || 0), 0),
    [payments]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search payments by method, status, ticket, or ID…"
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
                  {s === 'all' ? 'All payments' : 'My payments'}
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
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Total {scope === 'mine' ? 'spent' : 'collected'}:{' '}
            <span className="text-amber-400 font-mono font-medium">{formatCurrency(total)}</span>
          </span>
          {isAdmin && (
            <Button icon={Plus} onClick={openCreate}>
              New payment
            </Button>
          )}
        </div>
      </div>

      {(error || refundError) && <ErrorBanner message={error || refundError} />}

      {loading ? (
        <Spinner label="Loading payments…" />
      ) : !filteredPayments || filteredPayments.length === 0 ? (
        <Card>
          <EmptyState
            title="No payments found"
            message={search.trim() ? 'Try a different search term.' : 'Payment history will show up here.'}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs text-slate-600 dark:text-slate-400">
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Method</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Ticket</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((p) => {
                  // Refund is admin-only in the UI now — a regular user (even
                  // the payment's owner) no longer sees the refund action.
                  const canRefund = p.status?.toUpperCase() === 'PAID' && isAdmin;
                  return (
                    <tr key={p.paymentId} className="border-b border-slate-200 dark:border-slate-800 last:border-0 hover:bg-slate-100/40 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400">#{p.paymentId}</td>
                      <td className="px-5 py-3.5 font-mono text-amber-400">{formatCurrency(p.amount)}</td>
                      <td className="px-5 py-3.5 text-slate-900 dark:text-slate-100">{p.paymentMethod}</td>
                      <td className="px-5 py-3.5">
                        <Badge status={p.status} />
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400">#{p.ticketId}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          {canRefund && (
                            <button
                              onClick={() => setRefundTarget(p)}
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-violet-400 hover:bg-violet-400/10 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                              aria-label="Refund payment"
                              title="Refund"
                            >
                              <Undo2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteTarget(p)}
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-red-400 hover:bg-red-400/10 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
                              aria-label="Delete payment"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create payment modal (admin) */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New payment" subtitle="Record a manual payment">
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && <ErrorBanner message={formError} />}
          <Field label="Ticket" error={formErrors.ticketId} required>
            <Select value={form.ticketId} onChange={(e) => setForm({ ...form, ticketId: e.target.value })}>
              <option value="">Select a ticket…</option>
              {unpaidTickets.map((t) => (
                <option key={t.ticketId} value={t.ticketId}>
                  #{t.ticketId} · {t.ticketType}
                </option>
              ))}
            </Select>
          </Field>
          {/* Amount and user are read straight off the chosen ticket's tier
              instead of being typed in -- always in sync, never mismatched. */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Amount">
              <Input value={selectedTicket ? formatCurrency(selectedTicket.price) : '—'} disabled />
            </Field>
            <Field label="Method" error={formErrors.paymentMethod} required>
              <Select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                <option value="CARD">Card</option>
                <option value="CASH">Cash</option>
                <option value="MPESA">EVcplus</option>
              </Select>
            </Field>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {selectedTicket
              ? `Recorded as PAID, for user #${selectedTicket.userId}.`
              : 'Pick a ticket to auto-fill the amount and user.'}
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create payment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Refund confirmation */}
      <Modal open={!!refundTarget} onClose={() => setRefundTarget(null)} title="Refund this payment?" width="max-w-sm">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {formatCurrency(refundTarget?.amount)} will be refunded and the linked ticket cancelled.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={() => setRefundTarget(null)}>
            Cancel
          </Button>
          <Button variant="violet" loading={refunding} onClick={confirmRefund}>
            Confirm refund
          </Button>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete this payment?" width="max-w-sm">
        <p className="text-sm text-slate-600 dark:text-slate-400">This record will be permanently removed.</p>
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
