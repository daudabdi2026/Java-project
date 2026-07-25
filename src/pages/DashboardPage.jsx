import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Ticket,
  Wallet,
  TrendingUp,
  ArrowRight,
  History,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import StatCard from '../components/StatCard';
import TicketStub from '../components/TicketStub';
import Button from '../components/ui/Button';
import { SkeletonCard } from '../components/ui/Spinner';
import EmptyState, { ErrorBanner } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useFetch } from '../hooks/useFetch';
import eventService from '../services/eventService';
import ticketService from '../services/ticketService';
import paymentService from '../services/paymentService';
import { formatCurrency, formatDate } from '../utils/format';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const { data: events, loading: eventsLoading, error: eventsError } = useFetch(
    () => eventService.getAll(),
    []
  );
  const { data: tickets, loading: ticketsLoading, error: ticketsError } = useFetch(
    () => (isAdmin ? ticketService.getAll() : ticketService.getMy()),
    [isAdmin]
  );
  const { data: payments, loading: paymentsLoading, error: paymentsError } = useFetch(
    () => (isAdmin ? paymentService.getAll() : paymentService.getMy()),
    [isAdmin]
  );

  const loading = eventsLoading || ticketsLoading || paymentsLoading;
  const error = eventsError || ticketsError || paymentsError;

  const upcomingEvents = useMemo(() => {
    if (!events) return [];
    const today = new Date();
    return events
      .filter((e) => new Date(e.eventDate) >= new Date(today.toDateString()))
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate))
      .slice(0, 4);
  }, [events]);

  const ticketStatusBreakdown = useMemo(() => {
    if (!tickets) return [];
    const counts = {};
    tickets.forEach((t) => {
      counts[t.status] = (counts[t.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [tickets]);

  const totalRevenue = useMemo(() => {
    if (!payments) return 0;
    return payments
      .filter((p) => p.status?.toUpperCase() === 'PAID')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }, [payments]);

  const mySpend = totalRevenue;

  const eventTitleById = useMemo(() => {
    const map = {};
    (events || []).forEach((e) => (map[e.eventId] = e.title));
    return map;
  }, [events]);

  // "Last updates" feed — the latest tickets, payments and events, newest
  // first within each group (highest id = most recently created).
  const recentActivity = useMemo(() => {
    const recentTickets = (tickets || [])
      .slice()
      .sort((a, b) => (b.ticketId ?? 0) - (a.ticketId ?? 0))
      .slice(0, 3)
      .map((t) => ({
        key: `ticket-${t.ticketId}`,
        icon: Ticket,
        accent: 'violet',
        title: `Ticket #${t.ticketId}${t.status ? ` — ${t.status}` : ''}`,
        sub: eventTitleById[t.eventId] || 'Event unavailable',
      }));

    const recentPayments = (payments || [])
      .slice()
      .sort((a, b) => (b.paymentId ?? 0) - (a.paymentId ?? 0))
      .slice(0, 3)
      .map((p) => ({
        key: `payment-${p.paymentId}`,
        icon: Wallet,
        accent: 'gold',
        title: `Payment #${p.paymentId} — ${formatCurrency(p.amount || 0)}`,
        sub: p.status || 'Status unknown',
      }));

    const recentEvents = (events || [])
      .slice()
      .sort((a, b) => (b.eventId ?? 0) - (a.eventId ?? 0))
      .slice(0, 3)
      .map((e) => ({
        key: `event-${e.eventId}`,
        icon: CalendarDays,
        accent: 'gold',
        title: e.title,
        sub: `${e.location} · ${formatDate(e.eventDate)}`,
      }));

    return [...recentTickets, ...recentPayments, ...recentEvents];
  }, [tickets, payments, events, eventTitleById]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-semibold text-xl text-slate-900 dark:text-slate-100">
          Habeen wanaagsan, {user?.fullName?.split(' ')[0]} 👋
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {isAdmin
            ? "Here's how things look across every event today."
            : 'Here are your tickets and upcoming events.'}
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {/* Stat cards */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-4`}>
        {isAdmin ? (
          <>
            <StatCard icon={CalendarDays} label="Total events" value={events?.length ?? 0} accent="gold" />
            <StatCard icon={Ticket} label="Tickets issued" value={tickets?.length ?? 0} accent="violet" />
            <StatCard
              icon={Wallet}
              label="Revenue collected"
              value={formatCurrency(totalRevenue)}
              accent="gold"
            />
          </>
        ) : (
          <>
            <StatCard icon={CalendarDays} label="Upcoming events" value={upcomingEvents.length} accent="gold" />
            <StatCard icon={Ticket} label="My tickets" value={tickets?.length ?? 0} accent="violet" />
            <StatCard icon={Wallet} label="Total spent" value={formatCurrency(mySpend)} accent="gold" />
            <StatCard
              icon={TrendingUp}
              label="Active tickets"
              value={tickets?.filter((t) => t.status?.toUpperCase() === 'PAID').length ?? 0}
              accent="violet"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Ticket status chart (admin gets full breakdown, user gets same but smaller dataset) */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              Tickets by status
            </h3>
            <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate('/tickets')}>
              View all
            </Button>
          </div>
          {ticketStatusBreakdown.length === 0 ? (
            <EmptyState title="No tickets yet" message="Tickets you issue or buy will show up here." />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={ticketStatusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2e40" vertical={false} />
                <XAxis dataKey="status" stroke="#8c8fa3" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="#8c8fa3" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: '#1e2130', border: '1px solid #2a2e40', borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: '#f2f3f7' }}
                  cursor={{ fill: '#ffffff08' }}
                />
                <Bar dataKey="count" fill="#fbbf24" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Upcoming events list */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">Upcoming events</h3>
            <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate('/events')}>
              See all
            </Button>
          </div>
          {upcomingEvents.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
              <EmptyState title="Nothing scheduled" message="New events will appear here as soon as they're created." />
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((ev) => (
                <TicketStub
                  key={ev.eventId}
                  eyebrow={ev.location}
                  main={ev.title}
                  sub={`Capacity: ${ev.capacity}`}
                  stubLabel="Date"
                  stubValue={formatDate(ev.eventDate)}
                  onClick={() => navigate(`/events/${ev.eventId}`)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Last updates — most recent tickets, payments and events at a glance */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-amber-400" />
          <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">Last updates</h3>
        </div>
        {recentActivity.length === 0 ? (
          <EmptyState title="No recent activity" message="Ticket, payment and event updates will show up here." />
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentActivity.map((item) => (
              <li
                key={item.key}
                className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800"
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    item.accent === 'gold'
                      ? 'bg-amber-400/10 text-amber-400'
                      : 'bg-violet-400/10 text-violet-400'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.sub}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
