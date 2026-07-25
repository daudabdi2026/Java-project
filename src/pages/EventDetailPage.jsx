import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, CalendarDays, Users2, Ticket as TicketIcon, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Field, Select } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { ErrorBanner } from '../components/ui/EmptyState';
import { useFetch } from '../hooks/useFetch';
import eventService from '../services/eventService';
import ticketService from '../services/ticketService';
import ticketTierService from '../services/ticketTierService';
import { formatCurrency, formatDate } from '../utils/format';

const paymentMethods = ['CARD', 'CASH', 'MPESA'];

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: event, loading: eventLoading, error: eventError } = useFetch(
    () => eventService.getById(id),
    [id]
  );
  const { data: availability, loading: availLoading, refetch: refetchAvailability } = useFetch(
    () => eventService.getSeatAvailability(id),
    [id]
  );
  
  const { data: tiers, loading: tiersLoading, refetch: refetchTiers } = useFetch(
    () => ticketTierService.getByEvent(id),
    [id]
  );

  const [buyOpen, setBuyOpen] = useState(false);
  const [form, setForm] = useState({ tierId: '', paymentMethod: 'CARD' });
  const [formErrors, setFormErrors] = useState({});
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState(null);
  const [purchasedTicket, setPurchasedTicket] = useState(null);

  function openBuy() {
    setForm({ tierId: tiers?.[0] ? String(tiers[0].tierId) : '', paymentMethod: 'CARD' });
    setFormErrors({});
    setBuyError(null);
    setPurchasedTicket(null);
    setBuyOpen(true);
  }

  function validate() {
    const next = {};
    if (!form.tierId) next.tierId = 'Choose a ticket tier.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleBuy(e) {
    e.preventDefault();
    if (!validate()) return;
    setBuying(true);
    setBuyError(null);
    try {
      
      const result = await ticketService.buy({
        tierId: Number(form.tierId),
        paymentMethod: form.paymentMethod,
      });
      setPurchasedTicket(result);
      refetchAvailability();
      refetchTiers();
    } catch (err) {
      setBuyError(err.friendlyMessage || 'Could not complete the purchase.');
    } finally {
      setBuying(false);
    }
  }

  if (eventLoading) return <Spinner label="Loading event…" />;
  if (eventError || !event) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={eventError || 'Event not found.'} />
        <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate('/events')}>
          Back to events
        </Button>
      </div>
    );
  }

  const seatsAvailable = availability?.seatsAvailable ?? null;
  const soldOut = seatsAvailable === 0;
  const hasTiers = Boolean(tiers?.length);
  const buyDisabled = soldOut || (!tiersLoading && !hasTiers);

  return (
    <div className="space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 rounded"
      >
        <ArrowLeft className="w-4 h-4" /> Back to events
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6">
          <h1 className="font-semibold text-2xl text-slate-900 dark:text-slate-100">{event.title}</h1>
          <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4 text-sm text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4" /> {event.location}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4" /> {formatDate(event.eventDate)}
            </span>
            <span className="flex items-center gap-1.5">
              <Users2 className="w-4 h-4" /> Capacity {event.capacity}
            </span>
          </div>

          <div className="mt-6 pt-6 border-t border-dashed border-slate-300 dark:border-slate-700">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 mb-3">
              Seat availability
            </h3>
            {availLoading ? (
              <div className="animate-pulse bg-slate-100 dark:bg-slate-800 h-16 rounded-xl" />
            ) : availability ? (
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-100/50 dark:bg-slate-800/50 p-4 text-center">
                  <p className="font-semibold text-xl text-slate-900 dark:text-slate-100">
                    {availability.capacity}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Capacity</p>
                </div>
                <div className="rounded-xl bg-slate-100/50 dark:bg-slate-800/50 p-4 text-center">
                  <p className="font-semibold text-xl text-violet-400">
                    {availability.seatsSold}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Sold</p>
                </div>
                <div className="rounded-xl bg-slate-100/50 dark:bg-slate-800/50 p-4 text-center">
                  <p className="font-semibold text-xl text-amber-400">
                    {availability.seatsAvailable}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Available</p>
                </div>
              </div>
            ) : null}
          </div>
        </Card>

        <Card className="p-6 flex flex-col items-center text-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-400/10 flex items-center justify-center mb-4">
            <TicketIcon className="w-6 h-6 text-amber-400" />
          </div>
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Get your ticket</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 mb-4">
            {soldOut
              ? 'This event is sold out.'
              : !tiersLoading && !hasTiers
              ? 'No ticket tiers have been set up for this event yet.'
              : 'Pick a ticket tier, then pay to receive a scannable QR ticket.'}
          </p>
          <Button className="w-full" disabled={buyDisabled} onClick={openBuy}>
            {soldOut ? 'Sold out' : 'Buy ticket'}
          </Button>
        </Card>
      </div>

      <Modal
        open={buyOpen}
        onClose={() => setBuyOpen(false)}
        title={purchasedTicket ? 'Ticket confirmed' : 'Buy a ticket'}
        subtitle={event.title}
      >
        {purchasedTicket ? (
          <div className="flex flex-col items-center text-center py-2">
            <div className="p-4 bg-white rounded-xl mb-4">
              <QRCodeSVG value={purchasedTicket.qrCode} size={160} />
            </div>
            <p className="font-mono text-xs text-slate-600 dark:text-slate-400 break-all">{purchasedTicket.qrCode}</p>
            <div className="flex items-center gap-2 mt-4">
              <span className="text-sm text-slate-900 dark:text-slate-100 font-medium">
                {purchasedTicket.ticketType} · {formatCurrency(purchasedTicket.price)}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-4">
              Show this QR code at the door, or find it anytime under "My tickets".
            </p>
            <Button className="w-full mt-6" onClick={() => navigate('/tickets')}>
              Go to my tickets
            </Button>
          </div>
        ) : (
          <form onSubmit={handleBuy} className="space-y-4">
            {buyError && <ErrorBanner message={buyError} />}
            <Field label="Ticket tier" error={formErrors.tierId} required>
              <Select
                value={form.tierId}
                onChange={(e) => setForm({ ...form, tierId: e.target.value })}
              >
                <option value="" disabled>
                  Select a tier
                </option>
                {(tiers || []).map((t) => (
                  <option key={t.tierId} value={t.tierId} disabled={t.available <= 0}>
                    {t.tierName} · {formatCurrency(t.price)}
                    {t.available <= 0 ? ' (sold out)' : ` · ${t.available} left`}
                  </option>
                ))}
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
            <Button type="submit" loading={buying} icon={QrCode} className="w-full">
              Confirm & pay
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
