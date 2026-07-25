import { Loader2 } from 'lucide-react';

export default function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-16 text-slate-600 dark:text-slate-400 ${className}`}>
      <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 p-4">
      <div className="animate-pulse bg-slate-100 dark:bg-slate-800 w-10 h-10 rounded-lg shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="animate-pulse bg-slate-100 dark:bg-slate-800 h-3 w-1/3 rounded" />
        <div className="animate-pulse bg-slate-100 dark:bg-slate-800 h-2.5 w-1/4 rounded" />
      </div>
      <div className="animate-pulse bg-slate-100 dark:bg-slate-800 h-6 w-16 rounded-full" />
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
      <div className="animate-pulse bg-slate-100 dark:bg-slate-800 h-3 w-1/2 rounded" />
      <div className="animate-pulse bg-slate-100 dark:bg-slate-800 h-7 w-2/3 rounded" />
      <div className="animate-pulse bg-slate-100 dark:bg-slate-800 h-2.5 w-1/3 rounded" />
    </div>
  );
}
