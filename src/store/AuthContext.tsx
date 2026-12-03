import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { AuthUser, UserProfile } from '../core/types';
import { createUid, storageLayer } from '../core/storage/storage';

export interface GoogleAccountInput {
  email: string;
  displayName?: string;
  avatarUrl?: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  savedGoogleAccounts: AuthUser[];
  login: (username: string, password: string) => { ok: boolean; error?: string };
  register: (username: string, password: string, displayName?: string) => { ok: boolean; error?: string };
  loginWithGoogle: (payload: GoogleAccountInput) => { ok: boolean; error?: string };
  logout: () => void;
  updateProfile: (next: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function simpleHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return `h_${Math.abs(hash).toString(36)}`;
}

function formatNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'Atleta';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => storageLayer.getCurrentUser());
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const u = storageLayer.getCurrentUser();
    return u ? storageLayer.getProfile(u) : null;
  });
  const [usersVersion, setUsersVersion] = useState(0);

  const savedGoogleAccounts = useMemo<AuthUser[]>(() => {
    void usersVersion;
    return storageLayer
      .getUsers()
      .filter((u) => u.authProvider === 'google' || (u.email && u.email.includes('@')))
      .map(({ passwordHash: _ignored, ...rest }) => rest);
  }, [usersVersion]);

  const login = useCallback((usernameRaw: string, password: string) => {
    const normalized = usernameRaw.trim().toLowerCase();
    if (!normalized || !password) {
      return { ok: false, error: 'Ingresa correo/usuario y contraseña.' };
    }

    const users = storageLayer.getUsers();
    const existing = users.find(
      (u) => u.username === normalized || (u.email && u.email.toLowerCase() === normalized)
    );

    if (existing) {
      if (existing.authProvider === 'google' && !existing.passwordHash) {
        return {
          ok: false,
          error: 'Esta cuenta está vinculada con Google / Gmail. Accede usando el botón de Google.',
        };
      }
      if (existing.passwordHash !== simpleHash(password)) {
        return { ok: false, error: 'Contraseña incorrecta.' };
      }
      const authUser: AuthUser = {
        id: existing.id,
        username: existing.username,
        displayName: existing.displayName,
        email: existing.email,
        avatarUrl: existing.avatarUrl ?? null,
        authProvider: existing.authProvider || 'local',
        createdAt: existing.createdAt,
      };
      storageLayer.setCurrentUser(authUser);
      setUser(authUser);
      setProfile(storageLayer.getProfile(authUser));
      return { ok: true };
    }

    const isEmail = normalized.includes('@');
    const newUser: AuthUser = {
      id: createUid('usr'),
      username: isEmail ? normalized.split('@')[0] : normalized,
      displayName: isEmail ? formatNameFromEmail(normalized) : usernameRaw.trim(),
      email: isEmail ? normalized : '',
      avatarUrl: null,
      authProvider: 'local',
      createdAt: new Date().toISOString(),
    };
    storageLayer.saveUsers([...users, { ...newUser, passwordHash: simpleHash(password) }]);
    setUsersVersion((v) => v + 1);
    storageLayer.setCurrentUser(newUser);
    setUser(newUser);
    setProfile(storageLayer.getProfile(newUser));
    return { ok: true };
  }, []);

  const register = useCallback((usernameRaw: string, password: string, displayName?: string) => {
    const normalized = usernameRaw.trim().toLowerCase();
    if (normalized.length < 2) {
      return { ok: false, error: 'El usuario o correo debe tener al menos 2 caracteres.' };
    }
    if (password.length < 3) {
      return { ok: false, error: 'La contraseña debe tener al menos 3 caracteres.' };
    }
    const users = storageLayer.getUsers();
    if (
      users.some(
        (u) => u.username === normalized || (u.email && u.email.toLowerCase() === normalized)
      )
    ) {
      return { ok: false, error: 'Esa cuenta ya existe. Inicia sesión directamente.' };
    }

    const isEmail = normalized.includes('@');
    const newUser: AuthUser = {
      id: createUid('usr'),
      username: isEmail ? normalized.split('@')[0] : normalized,
      displayName: (displayName || (isEmail ? formatNameFromEmail(normalized) : usernameRaw)).trim(),
      email: isEmail ? normalized : '',
      avatarUrl: null,
      authProvider: 'local',
      createdAt: new Date().toISOString(),
    };
    storageLayer.saveUsers([...users, { ...newUser, passwordHash: simpleHash(password) }]);
    setUsersVersion((v) => v + 1);
    storageLayer.setCurrentUser(newUser);
    setUser(newUser);
    setProfile(storageLayer.getProfile(newUser));
    return { ok: true };
  }, []);

  const loginWithGoogle = useCallback((payload: GoogleAccountInput) => {
    const rawEmail = payload.email.trim().toLowerCase();
    if (!rawEmail) {
      return { ok: false, error: 'Ingresa tu correo de Google / Gmail.' };
    }
    const email = rawEmail.includes('@') ? rawEmail : `${rawEmail}@gmail.com`;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'El correo Gmail ingresado no tiene un formato válido.' };
    }

    const resolvedName = (payload.displayName || '').trim() || formatNameFromEmail(email);
    const resolvedAvatar = payload.avatarUrl ?? null;
    const baseUsername = email.split('@')[0].replace(/[^a-z0-9._-]/g, '') || 'atleta';

    const users = storageLayer.getUsers();
    const existingIdx = users.findIndex(
      (u) => (u.email && u.email.toLowerCase() === email) || u.username === baseUsername
    );

    if (existingIdx >= 0) {
      const existing = users[existingIdx];
      const updatedUser: AuthUser = {
        id: existing.id,
        username: existing.username,
        displayName: existing.displayName || resolvedName,
        email,
        avatarUrl: resolvedAvatar || existing.avatarUrl || null,
        authProvider: 'google',
        createdAt: existing.createdAt,
      };
      const updatedList = [...users];
      updatedList[existingIdx] = { ...existing, ...updatedUser };
      storageLayer.saveUsers(updatedList);
      setUsersVersion((v) => v + 1);

      const loadedProfile = storageLayer.getProfile(updatedUser);
      const syncedProfile: UserProfile = {
        ...loadedProfile,
        email: loadedProfile.email || email,
        displayName: loadedProfile.displayName || updatedUser.displayName,
        avatarUrl: resolvedAvatar || loadedProfile.avatarUrl || updatedUser.avatarUrl || null,
        authProvider: 'google',
      };
      storageLayer.saveProfile(updatedUser.id, syncedProfile);
      storageLayer.setCurrentUser(updatedUser);
      setUser(updatedUser);
      setProfile(syncedProfile);
      return { ok: true };
    }

    const newUser: AuthUser = {
      id: createUid('usr'),
      username: baseUsername,
      displayName: resolvedName,
      email,
      avatarUrl: resolvedAvatar,
      authProvider: 'google',
      createdAt: new Date().toISOString(),
    };

    storageLayer.saveUsers([...users, { ...newUser, passwordHash: '' }]);
    setUsersVersion((v) => v + 1);

    const nextProfile = storageLayer.getProfile(newUser);
    storageLayer.saveProfile(newUser.id, nextProfile);
    storageLayer.setCurrentUser(newUser);
    setUser(newUser);
    setProfile(nextProfile);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    storageLayer.setCurrentUser(null);
    setUser(null);
    setProfile(null);
  }, []);

  const updateProfile = useCallback(
    (next: UserProfile) => {
      if (!user) return;
      storageLayer.saveProfile(user.id, next);
      setProfile(next);

      // Sincronizar identidad básica del usuario autenticado (nombre, correo, foto)
      const nextAuthUser: AuthUser = {
        ...user,
        displayName: next.displayName || user.displayName,
        email: next.email ?? user.email,
        avatarUrl: next.avatarUrl ?? user.avatarUrl ?? null,
      };
      storageLayer.setCurrentUser(nextAuthUser);
      setUser(nextAuthUser);

      const users = storageLayer.getUsers();
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx >= 0) {
        const updatedList = [...users];
        updatedList[idx] = { ...updatedList[idx], ...nextAuthUser };
        storageLayer.saveUsers(updatedList);
        setUsersVersion((v) => v + 1);
      }
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      savedGoogleAccounts,
      login,
      register,
      loginWithGoogle,
      logout,
      updateProfile,
    }),
    [user, profile, savedGoogleAccounts, login, register, loginWithGoogle, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
