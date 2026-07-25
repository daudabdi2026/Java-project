// A small summary card used on the dashboard, e.g. "Total events: 12".
// `accent` just picks which color the icon badge uses.
export default function StatCard({ icon: Icon, label, value, hint, accent = 'gold' }) {
  const accentClasses =
    accent === 'violet' ? 'bg-violet-400/10 text-violet-400' : 'bg-amber-400/10 text-amber-400';

  return (
    <div className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-start justify-between gap-4 transition-all duration-300 ease-out hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-lg hover:shadow-black/10 hover:-translate-y-0.5">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2 truncate">{label}</p>
        <p className="font-semibold text-2xl text-slate-900 dark:text-slate-100">{value}</p>
        {hint && <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">{hint}</p>}
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 ease-out group-hover:scale-110 ${accentClasses}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
