
export default function TicketStub({ eyebrow, main, sub, stubLabel, stubValue, accent = 'gold', onClick, className = '' }) {
  const accentText = accent === 'violet' ? 'text-violet-400' : 'text-amber-400';
  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      onClick={onClick}
      className={`group relative flex w-full text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-all duration-300 ease-out ${
        onClick
          ? 'hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-lg hover:shadow-black/10 hover:-translate-y-0.5 cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2'
          : ''
      } ${className}`}
    >
      <div className="flex-1 min-w-0 p-5">
        {eyebrow && (
          <p className="text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium mb-1.5">
            {eyebrow}
          </p>
        )}
        <p className="font-semibold text-xl text-slate-900 dark:text-slate-100 truncate">{main}</p>
        {sub && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 truncate">{sub}</p>}
      </div>
      <div className="w-[22%] shrink-0 flex flex-col items-center justify-center p-3 bg-slate-100/40 dark:bg-slate-800/40 border-l-2 border-dashed border-slate-300 dark:border-slate-700">
        <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1 text-center">
          {stubLabel}
        </span>
        <span className={`font-mono font-semibold text-sm text-center ${accentText}`}>
          {stubValue}
        </span>
      </div>
    </Comp>
  );
}
