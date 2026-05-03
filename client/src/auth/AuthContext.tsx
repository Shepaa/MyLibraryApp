import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      if (tokenStore.get()) {
        try {
          const u = await api.me();
          setUser(u);
        } catch {
          tokenStore.clear();
        }
      }
      setLoading(false);
    };
    void init();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.login({ email, password });
    tokenStore.set(res.token);
    setUser(res.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await api.register({ name, email, password });
    tokenStore.set(res.token);
    setUser(res.user);
  };

  const logout = () => {
    void api.logout().catch(() => {});
    tokenStore.clear();
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
