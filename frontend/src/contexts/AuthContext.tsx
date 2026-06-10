import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/endpoints';
import { RoleName } from '../types';

type AuthUser = {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: RoleName;
  employeeId?: number | null;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  setSession: (payload: { token: string; user: AuthUser }) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const AUTH_TOKEN_KEY = 'auth_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrap = async () => {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const me = await authApi.me();
        setUser({ ...me, role: me.role as RoleName });
      } catch {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  const login = async (username: string, password: string) => {
    const result = await authApi.login(username, password);
    localStorage.setItem(AUTH_TOKEN_KEY, result.token);
    setUser(result.user as AuthUser);
  };

  const setSession = (payload: { token: string; user: AuthUser }) => {
    localStorage.setItem(AUTH_TOKEN_KEY, payload.token);
    setUser(payload.user);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setUser(null);
    }
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      setSession,
      logout
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
