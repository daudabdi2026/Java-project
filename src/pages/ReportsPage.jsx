import { useMemo } from 'react';
import { BarChart3, TrendingUp, FileBarChart, Ticket, Trophy, Sparkles, Wallet, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import Card, { CardHeader } from '../components/ui/Card';
import StatCard from '../components/StatCard';
import { SkeletonCard } from '../components/ui/Spinner';
import EmptyState, { ErrorBanner } from '../components/ui/EmptyState';
import { useFetch } from '../hooks/useFetch';
import { useTheme } from '../context/ThemeContext';
import eventService from '../services/eventService';
import userService from '../services/userService';
import reportService from '../services/reportService';
import { formatCurrency } from '../utils/format';
import { stripRolePrefix } from '../utils/roles';

const BAR_COLORS = ['#fbbf24', '#a78bfa', '#34d399', '#f87171', '#38bdf8', '#fb923c'];

// Medal styling for the top 3 ranks; everyone else gets a plain numbered badge.
const MEDAL_STYLES = [
  'bg-amber-400/10 text-amber-400',
  'bg-slate-300/20 text-slate-500 dark:text-slate-300',
  'bg-orange-400/10 text-orange-400',
];

function RankedRow({ rank, name, amount, meta, badge, share }) {
  return (
    <div className="px-3.5 py-3 rounded-xl transition-colors duration-200 hover:bg-slate-100 dark:hover:bg-slate-800">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[11px] font-semibold font-mono ${
              rank < 3 ? MEDAL_STYLES[rank] : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
            }`}
          >
            {rank === 0 ? <Trophy className="w-3 h-3" /> : rank + 1}
          </div>
          <span className="text-sm text-slate-900 dark:text-slate-100 truncate">{name}</span>
          {badge}
        </div>
        <div className="text-right shrink-0">
          <p className="font-mono text-sm font-medium text-slate-900 dark:text-slate-100">{formatCurrency(amount)}</p>
          {meta && <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{meta}</p>}
        </div>
      </div>
      {typeof share === 'number' && (
        <div className="mt-2 ml-9 flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-violet-400 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, share))}%` }}
            />
          </div>
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0 w-10 text-right">
            {share.toFixed(1)}%
          </span>
        </div>
      )}
    </div>
  );
}

// Turns "Ahmed Yusuf" into "AY" for the little avatar circle.
function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  const initials = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
  return initials.toUpperCase();
}

// Simple, clean leaderboard row for the Revenue by Admin/User card —
// avatar + name/role on the left, amount + a slim progress bar on the right.
function OrganizerRow({ rank, name, role, amount, eventCount, share }) {
  const isAdmin = role === 'ADMIN';
  const isTop = rank === 0 && amount > 0;
  return (
    <div className="flex items-center gap-3 px-3.5 py-3 rounded-xl transition-colors duration-200 hover:bg-slate-100 dark:hover:bg-slate-800">
      <div className="relative shrink-0">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold ${
            isAdmin
              ? 'bg-violet-400/15 text-violet-400'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          {getInitials(name)}
        </div>
        {isTop && (
          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center">
            <Trophy className="w-2.5 h-2.5 text-slate-900" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{name}</span>
          <span
            className={`text-[10px] font-medium uppercase tracking-wide ${
              isAdmin ? 'text-violet-400' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {isAdmin ? 'Admin' : 'User'}
          </span>
        </div>
        <div className="mt-1.5 h-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full ${isAdmin ? 'bg-violet-400' : 'bg-amber-400'}`}
            style={{ width: `${Math.max(2, Math.min(100, share))}%` }}
          />
        </div>
      </div>

      <div className="text-right shrink-0">
        <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
          {formatCurrency(amount)}
        </p>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{eventCount} event(s)</p>
      </div>
    </div>
  );
}

// Fixed colors for the recharts tooltip (the app only has a dark theme).
export default function ReportsPage() {
  // Recharts needs literal color values (it can't read Tailwind classes),
  // so the tooltip colors are picked here based on the current theme.
  const { theme } = useTheme();
  const tooltipBg = theme === 'dark' ? '#1e293b' : '#ffffff';
  const tooltipBorder = theme === 'dark' ? '#334155' : '#e2e8f0';
  const tooltipText = theme === 'dark' ? '#f1f5f9' : '#0f172a';
  const { data: events } = useFetch(() => eventService.getAll(), []);
  const { data: allUsers } = useFetch(() => userService.getAll(), []);

  // Automatically calculate revenue for every event as soon as the event
  // list is available — the organizer/admin doesn't have to pick anything.
  const {
    data: allEventRevenue,
    loading: allRevenueLoading,
    error: allRevenueError,
  } = useFetch(async () => {
    if (!events || events.length === 0) return [];
    const results = await Promise.allSettled(
      events.map((ev) => reportService.getEventRevenue(ev.eventId))
    );
    return results.map((r, i) => {
      if (r.status === 'fulfilled' && r.value) {
        return {
          eventId: events[i].eventId,
          eventTitle: r.value.eventTitle || events[i].title,
          totalRevenue: r.value.totalRevenue || 0,
          ticketsSold: r.value.ticketsSold || 0,
        };
      }
      return {
        eventId: events[i].eventId,
        eventTitle: events[i].title,
        totalRevenue: 0,
        ticketsSold: 0,
      };
    });
  }, [events]);

  const rankedAllEvents = useMemo(() => {
    if (!allEventRevenue?.length) return [];
    const total = allEventRevenue.reduce((sum, ev) => sum + (ev.totalRevenue || 0), 0) || 1;
    return [...allEventRevenue]
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .map((ev) => ({ ...ev, share: (ev.totalRevenue / total) * 100 }));
  }, [allEventRevenue]);

  const grandTotalRevenue = useMemo(
    () => (allEventRevenue || []).reduce((sum, ev) => sum + (ev.totalRevenue || 0), 0),
    [allEventRevenue]
  );

  // Automatically calculate revenue for every user in the system — both
  // Admins and regular Users — as soon as the user list is available.
  // Only Admin accounts can ever own an event (see EventsPage), so we only
  // hit the revenue endpoint for those; regular Users are trivially 0 with
  // no network call. Calling that endpoint for every regular user was what
  // caused everyone to show 0 (a flood of failing/irrelevant requests).
  const {
    data: allOrganizerRevenue,
    loading: allOrganizerLoading,
    error: allOrganizerError,
  } = useFetch(async () => {
    if (!allUsers || allUsers.length === 0) return [];
    const adminUsers = allUsers.filter((u) => stripRolePrefix(u.role).toUpperCase() === 'ADMIN');
    const results = await Promise.allSettled(
      adminUsers.map((u) => reportService.getOrganizerRevenue(u.userId))
    );
    const adminRows = results.map((r, i) => {
      const u = adminUsers[i];
      if (r.status === 'fulfilled' && r.value) {
        return {
          organizerId: u.userId,
          organizerName: r.value.organizerName || u.fullName,
          role: 'ADMIN',
          totalRevenue: Number(r.value.totalRevenue) || 0,
          eventCount: r.value.events?.length || 0,
        };
      }
      return {
        organizerId: u.userId,
        organizerName: u.fullName,
        role: 'ADMIN',
        totalRevenue: 0,
        eventCount: 0,
      };
    });
    const userRows = allUsers
      .filter((u) => stripRolePrefix(u.role).toUpperCase() !== 'ADMIN')
      .map((u) => ({
        organizerId: u.userId,
        organizerName: u.fullName,
        role: 'USER',
        totalRevenue: 0,
        eventCount: 0,
      }));
    return [...adminRows, ...userRows];
  }, [allUsers]);

  const rankedAllOrganizers = useMemo(() => {
    if (!allOrganizerRevenue?.length) return [];
    const total = allOrganizerRevenue.reduce((sum, o) => sum + (o.totalRevenue || 0), 0) || 1;
    return [...allOrganizerRevenue]
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .map((o) => ({ ...o, share: (o.totalRevenue / total) * 100 }));
  }, [allOrganizerRevenue]);

  const loading = allRevenueLoading || allOrganizerLoading;
  const totalTicketsSold = useMemo(
    () => (allEventRevenue || []).reduce((sum, ev) => sum + (ev.ticketsSold || 0), 0),
    [allEventRevenue]
  );
  const topEvent = rankedAllEvents[0];
  const topOrganizer = rankedAllOrganizers[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-amber-400/10 flex items-center justify-center">
          <FileBarChart className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h2 className="font-semibold text-xl text-slate-900 dark:text-slate-100">Reports</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">Revenue by event and by organizer, calculated automatically</p>
        </div>
      </div>

      {/* Summary — the headline numbers, at a glance */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Wallet}
          label="Total revenue"
          value={loading ? '—' : formatCurrency(grandTotalRevenue)}
          hint={loading ? 'Calculating…' : `${totalTicketsSold} tickets sold`}
          accent="gold"
        />
        <StatCard
          icon={Trophy}
          label="Top event"
          value={loading ? '—' : topEvent?.eventTitle || 'No data yet'}
          hint={topEvent ? formatCurrency(topEvent.totalRevenue) : undefined}
          accent="violet"
        />
        <StatCard
          icon={Users}
          label="Top contributor"
          value={loading ? '—' : topOrganizer?.organizerName || 'No data yet'}
          hint={topOrganizer ? formatCurrency(topOrganizer.totalRevenue) : undefined}
          accent="gold"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by event — calculated automatically, no selection needed */}
        <Card className="overflow-hidden">
          <CardHeader
            title="Revenue by event"
            subtitle={
              rankedAllEvents.length > 0
                ? `${rankedAllEvents.length} event${rankedAllEvents.length === 1 ? '' : 's'} ranked, calculated automatically`
                : 'Calculated automatically'
            }
            action={
              <div className="w-9 h-9 rounded-xl bg-amber-400/10 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4 text-amber-400" />
              </div>
            }
          />

          <div className="px-5 pb-5">
            {allRevenueError && <ErrorBanner message={allRevenueError} />}

            {allRevenueLoading && <SkeletonCard />}

            {!allRevenueLoading && !allRevenueError && rankedAllEvents.length === 0 && (
              <EmptyState
                icon={Sparkles}
                title="No revenue yet"
                message="Revenue will appear here automatically once events start selling tickets."
              />
            )}

            {!allRevenueLoading && rankedAllEvents.length > 0 && (
              <div className="space-y-1">
                <ResponsiveContainer width="100%" height={140}>
                  <BarChart data={rankedAllEvents}>
                    <XAxis dataKey="eventTitle" hide />
                    <Tooltip
                      contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, fontSize: 12 }}
                      labelStyle={{ color: tooltipText }}
                      cursor={{ fill: '#ffffff08' }}
                      formatter={(value) => formatCurrency(value)}
                    />
                    <Bar dataKey="totalRevenue" radius={[6, 6, 0, 0]} maxBarSize={40}>
                      {rankedAllEvents.map((entry, i) => (
                        <Cell key={entry.eventId} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>

                <div className="max-h-64 overflow-y-auto pr-0.5 divide-y divide-slate-200 dark:divide-slate-800">
                  {rankedAllEvents.map((ev, i) => (
                    <RankedRow
                      key={ev.eventId}
                      rank={i}
                      name={ev.eventTitle}
                      amount={ev.totalRevenue}
                      share={ev.share}
                      meta={
                        <span className="flex items-center justify-end gap-1">
                          <Ticket className="w-2.5 h-2.5" /> {ev.ticketsSold} sold
                        </span>
                      }
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Revenue by organizer — calculated automatically, no selection needed */}
        <Card className="overflow-hidden">
          <CardHeader
            title="Revenue by Admin/User"
            subtitle={
              rankedAllOrganizers.length > 0
                ? `${rankedAllOrganizers.length} people ranked, calculated automatically`
                : 'Every admin & user, calculated automatically'
            }
            action={
              <div className="w-9 h-9 rounded-xl bg-violet-400/10 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4 text-violet-400" />
              </div>
            }
          />

          <div className="px-5 pb-5">
            {allOrganizerError && <ErrorBanner message={allOrganizerError} />}

            {allOrganizerLoading && <SkeletonCard />}

            {!allOrganizerLoading && !allOrganizerError && rankedAllOrganizers.length === 0 && (
              <EmptyState
                icon={Sparkles}
                title="No revenue yet"
                message="Revenue will appear here automatically once admins/users' events start selling tickets."
              />
            )}

            {!allOrganizerLoading && rankedAllOrganizers.length > 0 && (
              <div className="max-h-[21rem] overflow-y-auto pr-0.5 space-y-0.5">
                {rankedAllOrganizers.map((o, i) => (
                  <OrganizerRow
                    key={o.organizerId}
                    rank={i}
                    name={o.organizerName}
                    role={o.role}
                    amount={o.totalRevenue}
                    eventCount={o.eventCount}
                    share={o.share}
                  />
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
