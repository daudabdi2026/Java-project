import { createContext, useCallback, useMemo, useState } from 'react';
import authService from '../services/authService';
import { isAdmin, stripRolePrefix } from '../utils/roles';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
 
  const [token, setToken] = useState(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('authUser');
    return null;
  });
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [loading, setLoading] = useState(false);

  const persist = useCallback((authResponse) => {
    const { token: newToken, ...rest } = authResponse;
    localStorage.setItem('token', newToken);
    localStorage.setItem('authUser', JSON.stringify(rest));
    setToken(newToken);
    setUser(rest);
  }, []);

  const login = useCallback(
    async (credentials) => {
      setLoading(true);
      setAuthError(null);
      try {
        const data = await authService.login(credentials);
        persist(data);
        return data;
      } catch (err) {
        setAuthError(err.friendlyMessage || 'Invalid email or password.');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [persist]
  );

  const register = useCallback(
    async (payload) => {
      setLoading(true);
      setAuthError(null);
      try {
        const data = await authService.register(payload);
        return data;
      } catch (err) {
        setAuthError(err.friendlyMessage || 'Could not create account.');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('authUser');
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isAdmin: isAdmin(user?.role),
      roleLabel: stripRolePrefix(user?.role),
      loading,
      authError,
      login,
      register,
      logout,
      setUser,
    }),
    [token, user, loading, authError, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
