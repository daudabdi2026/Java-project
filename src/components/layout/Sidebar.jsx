import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  CalendarDays,
  Ticket,
  Wallet,
  ScanLine,
  Users,
  BarChart3,
  TicketCheck,
  Layers,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid, adminOnly: true },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/tickets', label: 'Tickets', icon: Ticket },
  { to: '/payments', label: 'Payments', icon: Wallet },
  { to: '/attendance', label: 'Attendance', icon: ScanLine },
  { to: '/ticket-tiers', label: 'Ticket Tiers', icon: Layers },
  { to: '/users', label: 'Users', icon: Users, adminOnly: true },
  { to: '/reports', label: 'Reports', icon: BarChart3, adminOnly: true },
];

export default function Sidebar({ onNavigate }) {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    onNavigate?.();
    navigate('/login');
  }

  return (
    <div className="h-full flex flex-col bg-[#0f1c3d] dark:bg-[#0a1226] border-r border-white/10">
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-white/10 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-amber-400/10 flex items-center justify-center">
          <TicketCheck className="w-4 h-4 text-amber-400" />
        </div>
        <span className="font-semibold text-[15px] tracking-tight text-slate-100">Event Management System</span>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems
          .filter((item) => !item.adminOnly || isAdmin)
          .map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 ${
                  isActive
                    ? 'bg-amber-400/15 text-amber-400'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-400/10 outline-none focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          Log out
        </button>
      </div>
    </div>
  );
}
