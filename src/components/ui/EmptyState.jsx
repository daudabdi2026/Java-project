import { Inbox, AlertTriangle } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-slate-600 dark:text-slate-400" />
      </div>
      <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">{title}</h4>
      {message && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 max-w-xs">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-red-400/10 border border-red-400/30 text-red-400 text-sm px-4 py-3">
      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
