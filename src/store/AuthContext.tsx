import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import type { AuthUser, UserProfile } from '../core/types';
import { createUid, storageLayer } from '../core/storage/storage';
import { auth, googleProvider } from '../core/firebase/config';
import { firestoreService } from '../core/firebase/firestoreService';

export interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  authLoading: boolean;
  login: (username: string, password: string) => Promise<AuthResult>;
  register: (username: string, password: string, displayName?: string) => Promise<AuthResult>;
  loginWithGoogle: () => Promise<AuthResult>;
  logout: () => Promise<void>;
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

function mapFirebaseUser(fbUser: FirebaseUser): AuthUser {
  const email = fbUser.email || '';
  const username = email
    ? email.split('@')[0].replace(/[^a-z0-9._-]/gi, '').toLowerCase()
    : fbUser.uid.slice(0, 12);
  const isGoogle = fbUser.providerData.some((p) => p.providerId === 'google.com');

  return {
    id: fbUser.uid,
    username,
    displayName: fbUser.displayName || (email ? formatNameFromEmail(email) : 'Atleta'),
    email,
    avatarUrl: fbUser.photoURL || null,
    authProvider: isGoogle ? 'google' : 'local',
    isFirebase: true,
    createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
  };
}

function translateFirebaseAuthError(code?: string): string {
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de Google antes de completar el acceso.';
    case 'auth/cancelled-popup-request':
      return 'Solicitud de inicio de sesión cancelada. Inténtalo nuevamente.';
    case 'auth/unauthorized-domain':
      return 'Dominio no autorizado en Firebase Auth. Agrégalo en Authentication → Settings → Authorized domains.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.';
    case 'auth/email-already-in-use':
      return 'Este correo ya está registrado. Inicia sesión directamente.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/network-request-failed':
      return 'Sin conexión a internet. Verifica tu red e inténtalo de nuevo.';
    default:
      return 'No se pudo completar la autenticación con Firebase.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => storageLayer.getCurrentUser());
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const u = storageLayer.getCurrentUser();
    return u ? storageLayer.getProfile(u) : null;
  });
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // 1. Escuchar el estado real de Firebase Auth (Google y Correo/Contraseña) + redirect móvil
  useEffect(() => {
    void getRedirectResult(auth).catch(() => {
      // Silencioso si no hubo redirect pendiente
    });

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const mapped = mapFirebaseUser(fbUser);
        const localProfile = storageLayer.getProfile(mapped);
        const mergedProfile: UserProfile = {
          ...localProfile,
          displayName: localProfile.displayName || mapped.displayName,
          email: mapped.email || localProfile.email || '',
          avatarUrl: localProfile.avatarUrl || mapped.avatarUrl || null,
          authProvider: mapped.authProvider,
        };
        storageLayer.setCurrentUser(mapped);
        storageLayer.saveProfile(mapped.id, mergedProfile);
        setUser(mapped);
        setProfile(mergedProfile);
      } else {
        // Si la sesión anterior era de Firebase y ahora expiró o se cerró, limpiarla;
        // si era una cuenta estrictamente local offline, conservarla.
        const stored = storageLayer.getCurrentUser();
        if (stored?.isFirebase) {
          storageLayer.setCurrentUser(null);
          setUser(null);
          setProfile(null);
        }
      }
      setAuthLoading(false);
    });

    return () => unsub();
  }, []);

  // 2. Suscripción en tiempo real al perfil biométrico y meta semanal en Cloud Firestore
  useEffect(() => {
    if (!user?.isFirebase) return;
    const localBase = storageLayer.getProfile(user);
    const unsub = firestoreService.subscribeUserProfile(user.id, localBase, (remoteProfile) => {
      storageLayer.saveProfile(user.id, remoteProfile);
      setProfile(remoteProfile);
    });
    return () => unsub();
  }, [user]);

  const loginLocalFallback = useCallback((usernameRaw: string, password: string): AuthResult => {
    const normalized = usernameRaw.trim().toLowerCase();
    const users = storageLayer.getUsers();
    const existing = users.find(
      (u) => u.username === normalized || (u.email && u.email.toLowerCase() === normalized)
    );

    if (existing) {
      if (existing.passwordHash !== simpleHash(password)) {
        return { ok: false, error: 'Contraseña incorrecta.' };
      }
      const authUser: AuthUser = {
        id: existing.id,
        username: existing.username,
        displayName: existing.displayName,
        email: existing.email,
        avatarUrl: existing.avatarUrl ?? null,
        authProvider: 'local',
        isFirebase: false,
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
      isFirebase: false,
      createdAt: new Date().toISOString(),
    };
    storageLayer.saveUsers([...users, { ...newUser, passwordHash: simpleHash(password) }]);
    storageLayer.setCurrentUser(newUser);
    setUser(newUser);
    setProfile(storageLayer.getProfile(newUser));
    return { ok: true };
  }, []);

  const login = useCallback(
    async (usernameRaw: string, password: string): Promise<AuthResult> => {
      const normalized = usernameRaw.trim().toLowerCase();
      if (!normalized || !password) {
        return { ok: false, error: 'Ingresa correo/usuario y contraseña.' };
      }

      if (normalized.includes('@')) {
        try {
          await signInWithEmailAndPassword(auth, normalized, password);
          return { ok: true };
        } catch (err: unknown) {
          const code = (err as { code?: string })?.code;
          if (code === 'auth/network-request-failed') {
            return loginLocalFallback(usernameRaw, password);
          }
          return { ok: false, error: translateFirebaseAuthError(code) };
        }
      }

      return loginLocalFallback(usernameRaw, password);
    },
    [loginLocalFallback]
  );

  const register = useCallback(
    async (usernameRaw: string, password: string, displayName?: string): Promise<AuthResult> => {
      const normalized = usernameRaw.trim().toLowerCase();
      if (normalized.length < 2) {
        return { ok: false, error: 'El correo o usuario debe tener al menos 2 caracteres.' };
      }
      if (password.length < 6 && normalized.includes('@')) {
        return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
      }
      if (password.length < 3) {
        return { ok: false, error: 'La contraseña debe tener al menos 3 caracteres.' };
      }

      if (normalized.includes('@')) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, normalized, password);
          const cleanName = (displayName || formatNameFromEmail(normalized)).trim();
          if (cleanName) {
            await updateFirebaseAuthProfile(cred.user, { displayName: cleanName });
          }
          const mapped = mapFirebaseUser(cred.user);
          mapped.displayName = cleanName || mapped.displayName;
          const initialProfile = storageLayer.getProfile(mapped);
          initialProfile.displayName = mapped.displayName;
          storageLayer.saveProfile(mapped.id, initialProfile);
          void firestoreService.saveUserProfile(mapped.id, initialProfile);
          storageLayer.setCurrentUser(mapped);
          setUser(mapped);
          setProfile(initialProfile);
          return { ok: true };
        } catch (err: unknown) {
          const code = (err as { code?: string })?.code;
          if (code === 'auth/network-request-failed') {
            return loginLocalFallback(usernameRaw, password);
          }
          return { ok: false, error: translateFirebaseAuthError(code) };
        }
      }

      const users = storageLayer.getUsers();
      if (users.some((u) => u.username === normalized)) {
        return { ok: false, error: 'Ese usuario ya existe. Inicia sesión directamente.' };
      }
      const newUser: AuthUser = {
        id: createUid('usr'),
        username: normalized,
        displayName: (displayName || usernameRaw).trim(),
        email: '',
        avatarUrl: null,
        authProvider: 'local',
        isFirebase: false,
        createdAt: new Date().toISOString(),
      };
      storageLayer.saveUsers([...users, { ...newUser, passwordHash: simpleHash(password) }]);
      storageLayer.setCurrentUser(newUser);
      setUser(newUser);
      setProfile(storageLayer.getProfile(newUser));
      return { ok: true };
    },
    [loginLocalFallback]
  );

  const loginWithGoogle = useCallback(async (): Promise<AuthResult> => {
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return { ok: true };
        } catch (redirErr: unknown) {
          return {
            ok: false,
            error: translateFirebaseAuthError((redirErr as { code?: string })?.code),
          };
        }
      }
      return { ok: false, error: translateFirebaseAuthError(code) };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Continuar limpiando sesión local aunque no haya red
    }
    storageLayer.setCurrentUser(null);
    setUser(null);
    setProfile(null);
  }, []);

  const updateProfile = useCallback(
    (next: UserProfile) => {
      if (!user) return;
      storageLayer.saveProfile(user.id, next);
      setProfile(next);

      const nextAuthUser: AuthUser = {
        ...user,
        displayName: next.displayName || user.displayName,
        email: next.email ?? user.email,
        avatarUrl: next.avatarUrl ?? user.avatarUrl ?? null,
      };
      storageLayer.setCurrentUser(nextAuthUser);
      setUser(nextAuthUser);

      if (user.isFirebase) {
        void firestoreService.saveUserProfile(user.id, next);
      } else {
        const users = storageLayer.getUsers();
        const idx = users.findIndex((u) => u.id === user.id);
        if (idx >= 0) {
          const updatedList = [...users];
          updatedList[idx] = { ...updatedList[idx], ...nextAuthUser };
          storageLayer.saveUsers(updatedList);
        }
      }
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authLoading,
      login,
      register,
      loginWithGoogle,
      logout,
      updateProfile,
    }),
    [user, profile, authLoading, login, register, loginWithGoogle, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
