export default function Card({ children, className = '', hover = true, as: As = 'div', ...props }) {
  return (
    <As
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl transition-all duration-300 ease-out ${
        hover
          ? 'hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-lg hover:shadow-black/10 hover:-translate-y-0.5'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </As>
  );
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-4 p-5 pb-4">
      <div>
        <h3 className="font-semibold text-[15px] text-slate-900 dark:text-slate-100">{title}</h3>
        {subtitle && <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
