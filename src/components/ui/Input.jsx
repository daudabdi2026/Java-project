export function Field({ label, error, hint, children, required }) {
  return (
    <label className="block">
      {label && (
        <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5 tracking-wide">
          {label}
          {required && <span className="text-amber-400"> *</span>}
        </span>
      )}
      {children}
      {error && <span className="block text-xs text-red-400 mt-1.5">{error}</span>}
      {!error && hint && <span className="block text-xs text-slate-400 dark:text-slate-500 mt-1.5">{hint}</span>}
    </label>
  );
}

const baseClasses =
  'w-full rounded-lg bg-slate-100 dark:bg-slate-800 border px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 ' +
  'placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 transition-colors';

export default function Input({ error, className = '', ...props }) {
  return (
    <input
      className={`${baseClasses} ${
        error ? 'border-red-400' : 'border-slate-300 dark:border-slate-700 focus:border-amber-400'
      } ${className}`}
      {...props}
    />
  );
}

export function Select({ error, className = '', children, ...props }) {
  return (
    <select
      className={`${baseClasses} ${
        error ? 'border-red-400' : 'border-slate-300 dark:border-slate-700 focus:border-amber-400'
      } ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ error, className = '', ...props }) {
  return (
    <textarea
      className={`${baseClasses} resize-none ${
        error ? 'border-red-400' : 'border-slate-300 dark:border-slate-700 focus:border-amber-400'
      } ${className}`}
      {...props}
    />
  );
}
