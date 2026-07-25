import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RoleRoute({ adminOnly = false, redirectTo = '/dashboard' }) {
  const { isAdmin } = useAuth();

  if (adminOnly && !isAdmin) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
