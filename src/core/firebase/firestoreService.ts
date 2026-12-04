import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type { Routine, UserProfile, WorkoutLog } from '../types';
import { db } from './config';

// Firestore rechaza valores `undefined`; esta utilidad limpia profundamente cualquier objeto antes de escribir.
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        clean[k] = stripUndefined(v);
      }
    }
    return clean as T;
  }
  return value;
}

export const firestoreService = {
  // 1. Perfil biométrico, foto/portada y meta semanal (users/{uid})
  subscribeUserProfile(
    uid: string,
    localFallback: UserProfile,
    onUpdate: (profile: UserProfile) => void
  ): Unsubscribe {
    const ref = doc(db, 'users', uid);
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { profile?: UserProfile };
          if (data?.profile) {
            onUpdate({
              ...localFallback,
              ...data.profile,
              measurements: {
                ...localFallback.measurements,
                ...(data.profile.measurements || {}),
              },
            });
            return;
          }
        }
        // Si es la primera vez en la nube, subir el perfil local inicial
        void this.saveUserProfile(uid, localFallback);
      },
      () => {
        // Silencioso: la app continúa operando con el respaldo local offline
      }
    );
  },

  async saveUserProfile(uid: string, profile: UserProfile): Promise<void> {
    try {
      const ref = doc(db, 'users', uid);
      await setDoc(
        ref,
        {
          profile: stripUndefined(profile),
          updatedAt: Date.now(),
        },
        { merge: true }
      );
    } catch {
      // Mantiene persistencia local sin interrumpir al usuario
    }
  },

  // 2. Rutinas personalizadas, orden y favoritas públicas/privadas (users/{uid}/appData/routines)
  subscribeUserRoutines(
    uid: string,
    localFallback: Routine[],
    onUpdate: (routines: Routine[]) => void
  ): Unsubscribe {
    const ref = doc(db, 'users', uid, 'appData', 'routines');
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { items?: Routine[] };
          if (Array.isArray(data?.items) && data.items.length > 0) {
            onUpdate(data.items);
            return;
          }
        }
        // Sembrar en la nube las rutinas locales existentes si el usuario aún no tiene documento remoto
        if (localFallback.length > 0) {
          void this.saveUserRoutines(uid, localFallback);
        }
      },
      () => {
        // Modo offline resiliente
      }
    );
  },

  async saveUserRoutines(uid: string, routines: Routine[]): Promise<void> {
    try {
      const ref = doc(db, 'users', uid, 'appData', 'routines');
      await setDoc(ref, {
        items: stripUndefined(routines),
        updatedAt: Date.now(),
      });
    } catch {
      // Mantiene persistencia local sin interrumpir al usuario
    }
  },

  // 3. Historial de sesiones y rachas (subcolección users/{uid}/workoutLogs/{logId})
  subscribeUserWorkoutLogs(
    uid: string,
    localFallback: WorkoutLog[],
    onUpdate: (logs: WorkoutLog[]) => void
  ): Unsubscribe {
    const colRef = collection(db, 'users', uid, 'workoutLogs');
    const q = query(colRef, orderBy('finishedAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const remoteLogs: WorkoutLog[] = [];
        const remoteIds = new Set<string>();
        snapshot.forEach((d) => {
          const log = d.data() as WorkoutLog;
          if (log && log.id) {
            remoteLogs.push(log);
            remoteIds.add(log.id);
          }
        });

        // Subir cualquier entrenamiento creado offline que todavía no exista en Firestore
        const unsyncedLocal = localFallback.filter((l) => l.id && !remoteIds.has(l.id));
        for (const pending of unsyncedLocal) {
          void this.saveWorkoutLog(uid, pending);
        }

        const merged = [...unsyncedLocal, ...remoteLogs].sort(
          (a, b) => (b.finishedAt || 0) - (a.finishedAt || 0)
        );
        onUpdate(merged);
      },
      () => {
        // Modo offline resiliente
      }
    );
  },

  async saveWorkoutLog(uid: string, log: WorkoutLog): Promise<void> {
    try {
      const ref = doc(db, 'users', uid, 'workoutLogs', log.id);
      await setDoc(ref, stripUndefined(log));
    } catch {
      // Se conservará en localStorage y se subirá en la próxima reconexión
    }
  },
};
