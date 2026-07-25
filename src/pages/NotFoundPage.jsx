import { Link } from 'react-router-dom';
import { TicketX } from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';

export default function NotFoundPage() {
  // Dashboard is admin-only, so send everyone else to /events instead.
  const { isAdmin } = useAuth();
  const homePath = isAdmin ? '/dashboard' : '/events';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-slate-950 px-4 text-center">
      <div className="w-14 h-14 rounded-2xl bg-amber-400/10 flex items-center justify-center mb-5">
        <TicketX className="w-7 h-7 text-amber-400" />
      </div>
      <h1 className="font-semibold text-3xl text-slate-900 dark:text-slate-100">404</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-xs">
        This page doesn't exist — looks like this ticket doesn't scan.
      </p>
      <Link to={homePath} className="mt-6">
        <Button>Back home</Button>
      </Link>
    </div>
  );
}
