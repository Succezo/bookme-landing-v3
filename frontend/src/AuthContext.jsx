/**
 * AuthContext - Authentication context for the BookMe platform
 *
 * Side effects:
 *   - On login: identifies the user to Microsoft Clarity for cross-session
 *     stitching (admin sessions in particular are valuable to track).
 *   - On logout: removes Clarity user_id tag.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { clarityIdentify, clarityEvent, claritySet } from './utils/clarity.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    try {
      const s = localStorage.getItem('bookme_admin');
      return localStorage.getItem('bookme_token') && s ? JSON.parse(s) : null;
    } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem('bookme_token'));

  const login = (data) => {
    setAdmin(data.admin);
    setToken(data.token);
    localStorage.setItem('bookme_admin', JSON.stringify(data.admin));
    localStorage.setItem('bookme_token', data.token);

    // Identify this user to Clarity so their admin actions can be filtered.
    try {
      if (data.admin) {
        const userId = data.admin.id || data.admin.email;
        clarityIdentify(userId, data.admin.email);
        claritySet('role', data.admin.role || 'admin');
        clarityEvent('admin_login', { email: data.admin.email, role: data.admin.role });
      }
    } catch (_) { /* noop */ }
  };

  const logout = () => {
    try {
      const wasLoggedIn = !!admin;
      clarityEvent(wasLoggedIn ? 'admin_logout' : 'session_cleared');
    } catch (_) { /* noop */ }
    setAdmin(null);
    setToken(null);
    localStorage.removeItem('bookme_admin');
    localStorage.removeItem('bookme_token');
  };

  // On mount, identify any restored session.
  useEffect(() => {
    if (admin) {
      try {
        clarityIdentify(admin.id || admin.email, admin.email);
        claritySet('role', admin.role || 'admin');
      } catch (_) { /* noop */ }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AuthContext.Provider value={{ admin, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
