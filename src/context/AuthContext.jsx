import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { resetDatingStatus } from '../lib/datingStatus';
import { resetAnnouncements } from '../lib/announcements';
import { resetPremium } from '../lib/premium';
import { disablePush } from '../pwa/push';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const u = localStorage.getItem('user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const login = useCallback((userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    resetDatingStatus();
    resetAnnouncements();
    resetPremium();
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    resetDatingStatus();
    resetAnnouncements();
    resetPremium();
    // Cet appareil ne doit plus recevoir les notifications du compte qui se déconnecte.
    disablePush({ server: false }).catch(() => {});
    setUser(null);
  }, []);

  // Données du compte modifiées (nom) : même session, nouvelles informations.
  const updateUser = useCallback((patch) => {
    setUser((current) => {
      const next = { ...current, ...patch };
      localStorage.setItem('user', JSON.stringify(next));
      return next;
    });
  }, []);

  useEffect(() => {
    const onLogout = () => logout();
    window.addEventListener('auth:logout', onLogout);
    setLoading(false);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, [logout]);

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser, loading, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
