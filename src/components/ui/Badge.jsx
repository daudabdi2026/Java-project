import { titleCaseStatus } from '../../utils/format';

const statusColors = {
  PAID: 'text-emerald-400 bg-emerald-400/10',
  CHECKED_IN: 'text-emerald-400 bg-emerald-400/10',
  ACTIVE: 'text-emerald-400 bg-emerald-400/10',
  UNPAID: 'text-amber-400 bg-amber-400/10',
  PENDING: 'text-amber-400 bg-amber-400/10',
  CANCELLED: 'text-red-400 bg-red-400/10',
  REFUNDED: 'text-violet-400 bg-violet-400/10',
  ADMIN: 'text-violet-400 bg-violet-400/10',
  USER: 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800',
};

export default function Badge({ status, children }) {
  const key = (status || '').toUpperCase();
  const classes = statusColors[key] || 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ${classes}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {children || titleCaseStatus(status)}
    </span>
  );
}
