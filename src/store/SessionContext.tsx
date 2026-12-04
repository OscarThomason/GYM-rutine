import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  analyzeRoutineFocus,
  flattenRoutineBlocks,
  type CatalogExercise,
  type ExerciseHistoryEntry,
  type Routine,
  type RoutineExercise,
  type SessionState,
  type SuperserieBlock,
  type WorkoutLog,
} from '../core/types';
import {
  catalogToRoutineExercise,
  createUid,
  storageLayer,
} from '../core/storage/storage';
import { audioEngine } from '../core/audio/audioEngine';
import { firestoreService } from '../core/firebase/firestoreService';
import { useAuth } from './AuthContext';

const INITIAL_SESSION: SessionState = {
  status: 'IDLE',
  isPaused: false,
  routineId: null,
  routineTitle: '',
  focusCategory: 'push',
  blocks: [],
  activeBlockIndex: 0,
  startedAt: null,
  accumulatedSec: 0,
  elapsedSec: 0,
  rest: null,
  totalVolumeKg: 0,
  completedSetsCount: 0,
  totalSetsCount: 0,
  prCount: 0,
  lastCompletedLog: null,
};

function computeSessionMetrics(blocks: SuperserieBlock[]) {
  let totalVolumeKg = 0;
  let completedSetsCount = 0;
  let totalSetsCount = 0;
  let prCount = 0;

  for (const blk of blocks) {
    const exList = [blk.exerciseA, blk.exerciseB].filter(Boolean) as RoutineExercise[];
    for (const ex of exList) {
      for (const s of ex.sets) {
        totalSetsCount += 1;
        if (s.completed) {
          completedSetsCount += 1;
          const rawWeight = s.weight ?? 0;
          const rawReps = s.reps ?? 0;
          const weightKg = s.unit === 'lb' ? rawWeight * 0.453592 : rawWeight;
          totalVolumeKg += Math.round(weightKg * rawReps);
          if (s.isPR) prCount += 1;
        }
      }
    }
  }

  return { totalVolumeKg, completedSetsCount, totalSetsCount, prCount };
}

function extractMusclesForExercise(ex: RoutineExercise, intensity: number, map: Record<string, number>) {
  const rawMuscles = ex.primaryMuscles?.length ? ex.primaryMuscles : [ex.muscleGroup];
  const exNameLower = ex.name.toLowerCase();

  for (const m of rawMuscles) {
    if (m.toLowerCase() === 'piernas') {
      if (/femoral|rumano|isquio|peso muerto/.test(exNameLower)) {
        map['Femorales'] = Math.min(1, (map['Femorales'] || 0) + intensity * 0.95);
        map['Glúteos'] = Math.min(1, (map['Glúteos'] || 0) + intensity * 0.65);
      } else if (/sentadilla|prensa|cuádriceps|cuadriceps|extensión|extension|zancada/.test(exNameLower)) {
        map['Cuádriceps'] = Math.min(1, (map['Cuádriceps'] || 0) + intensity * 0.95);
        if (/sentadilla|zancada/.test(exNameLower)) {
          map['Glúteos'] = Math.min(1, (map['Glúteos'] || 0) + intensity * 0.6);
        }
      } else {
        map['Cuádriceps'] = Math.min(1, (map['Cuádriceps'] || 0) + intensity * 0.8);
        map['Femorales'] = Math.min(1, (map['Femorales'] || 0) + intensity * 0.8);
      }
    } else {
      map[m] = Math.min(1, (map[m] || 0) + intensity * 0.9);
    }
  }
}

function computeMusclesWorked(blocks: SuperserieBlock[]): Record<string, number> {
  const map: Record<string, number> = {};
  let anyCompleted = false;

  for (const blk of blocks) {
    const exList = [blk.exerciseA, blk.exerciseB].filter(Boolean) as RoutineExercise[];
    for (const ex of exList) {
      const done = ex.sets.filter((s) => s.completed).length;
      if (done === 0) continue;
      anyCompleted = true;
      const intensity = Math.min(1, done / 3);
      extractMusclesForExercise(ex, intensity, map);
    }
  }

  // Si finalizó la sesión sin marcar checks individuales, derivar los músculos objetivo de esa rutina
  if (!anyCompleted) {
    for (const blk of blocks) {
      const exList = [blk.exerciseA, blk.exerciseB].filter(Boolean) as RoutineExercise[];
      for (const ex of exList) {
        extractMusclesForExercise(ex, 0.75, map);
      }
    }
  }

  return map;
}

function cloneBlocksForSession(blocks: SuperserieBlock[]): SuperserieBlock[] {
  return blocks.map((blk) => {
    const cloneEx = (ex: RoutineExercise): RoutineExercise => ({
      ...ex,
      sets: ex.sets.map((s, idx) => ({
        ...s,
        id: createUid('set'),
        setNumber: idx + 1,
        // Regla estricta: todos los inputs de sesión inician vacíos (null -> "")
        previousWeight: null,
        previousReps: null,
        weight: null,
        reps: null,
        rpe: null,
        completed: false,
        isPR: false,
      })),
    });
    return {
      ...blk,
      exerciseA: cloneEx(blk.exerciseA),
      exerciseB: blk.exerciseB ? cloneEx(blk.exerciseB) : null,
    };
  });
}

interface SessionContextValue {
  session: SessionState;
  workoutLogs: WorkoutLog[];
  startSession: (routine: Routine) => void;
  toggleSessionPause: () => void;
  addExerciseToActiveSession: (ex: CatalogExercise) => void;
  setActiveBlockIndex: (index: number) => void;
  updateSetField: (
    blockId: string,
    side: 'A' | 'B',
    setId: string,
    field: 'weight' | 'reps' | 'rpe',
    value: number | null
  ) => void;
  toggleSetComplete: (blockId: string, side: 'A' | 'B', setId: string) => boolean;
  addSetToExercise: (blockId: string, side: 'A' | 'B') => void;
  removeLastSetFromExercise: (blockId: string, side: 'A' | 'B') => void;
  updateExerciseRestTime: (blockId: string, side: 'A' | 'B', restTime: number) => void;
  updateExerciseNotes: (blockId: string, side: 'A' | 'B', notes: string) => void;
  replaceSessionExercise: (blockId: string, side: 'A' | 'B', replacement: CatalogExercise) => void;
  reorderSessionBlocks: (fromIndex: number, toIndex: number) => void;
  adjustRestTimer: (deltaSec: number) => void;
  toggleRestPause: () => void;
  skipRestTimer: () => void;
  finishSession: () => WorkoutLog | null;
  dismissCompletedSummary: () => void;
  cancelSession: () => void;
  getExerciseHistory: (exerciseId: string, exerciseName: string) => ExerciseHistoryEntry[];
}

const SessionContext = createContext<SessionContextValue | null>(null);

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [session, setSession] = useState<SessionState>(INITIAL_SESSION);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);

  // Regla obligatoria: Al iniciar sesión o cambiar usuario, el estado SIEMPRE arranca en IDLE
  useEffect(() => {
    setSession(INITIAL_SESSION);
    if (!user) {
      setWorkoutLogs([]);
      return;
    }
    const localLogs = storageLayer.getWorkoutLogs(user.id);
    setWorkoutLogs(localLogs);

    if (!user.isFirebase) return;
    const unsub = firestoreService.subscribeUserWorkoutLogs(user.id, localLogs, (mergedLogs) => {
      storageLayer.saveWorkoutLogs(user.id, mergedLogs);
      setWorkoutLogs(mergedLogs);
    });
    return () => unsub();
  }, [user]);

  // Cronómetro preciso basado en Date.now() + soporte de pausa/reanudación + temporizador de descanso
  useEffect(() => {
    if (session.status !== 'ACTIVE' && session.status !== 'RESTING') return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      setSession((prev) => {
        if (prev.status !== 'ACTIVE' && prev.status !== 'RESTING') return prev;
        const elapsedSec = prev.isPaused
          ? prev.accumulatedSec
          : prev.startedAt
          ? prev.accumulatedSec + Math.max(0, Math.floor((now - prev.startedAt) / 1000))
          : prev.accumulatedSec;

        let nextRest = prev.rest;
        let nextStatus = prev.status;

        if (prev.rest && prev.rest.active && !prev.rest.paused && !prev.isPaused) {
          const remaining = Math.max(0, Math.ceil((prev.rest.endsAt - now) / 1000));
          if (remaining <= 0) {
            audioEngine.play('restDone');
            nextRest = null;
            nextStatus = 'ACTIVE';
          } else {
            if (remaining <= 3 && remaining !== prev.rest.remainingSec) {
              audioEngine.play('restTick');
            }
            nextRest = { ...prev.rest, remainingSec: remaining };
          }
        }

        if (
          elapsedSec === prev.elapsedSec &&
          nextStatus === prev.status &&
          nextRest?.remainingSec === prev.rest?.remainingSec
        ) {
          return prev;
        }

        return {
          ...prev,
          status: nextStatus,
          elapsedSec,
          rest: nextRest,
        };
      });
    }, 400);

    return () => window.clearInterval(interval);
  }, [session.status]);

  const startSession = useCallback((routine: Routine) => {
    const blocks = cloneBlocksForSession(routine.blocks);
    const metrics = computeSessionMetrics(blocks);
    const analysis = analyzeRoutineFocus(flattenRoutineBlocks(blocks));
    audioEngine.play('sessionStart');

    setSession({
      status: 'ACTIVE',
      isPaused: false,
      routineId: routine.id,
      routineTitle: routine.title,
      focusCategory: analysis.focusCategory,
      blocks,
      activeBlockIndex: 0,
      startedAt: Date.now(),
      accumulatedSec: 0,
      elapsedSec: 0,
      rest: null,
      ...metrics,
      lastCompletedLog: null,
    });
  }, []);

  const toggleSessionPause = useCallback(() => {
    audioEngine.play('click');
    setSession((prev) => {
      if (prev.status !== 'ACTIVE' && prev.status !== 'RESTING') return prev;
      const now = Date.now();
      if (!prev.isPaused) {
        const currentElapsed = prev.startedAt
          ? prev.accumulatedSec + Math.max(0, Math.floor((now - prev.startedAt) / 1000))
          : prev.accumulatedSec;
        return {
          ...prev,
          isPaused: true,
          accumulatedSec: currentElapsed,
          elapsedSec: currentElapsed,
          startedAt: null,
        };
      }
      return {
        ...prev,
        isPaused: false,
        startedAt: now,
        rest: prev.rest
          ? { ...prev.rest, endsAt: now + prev.rest.remainingSec * 1000 }
          : null,
      };
    });
  }, []);

  const addExerciseToActiveSession = useCallback((ex: CatalogExercise) => {
    audioEngine.play('setComplete');
    const baseEx = catalogToRoutineExercise(ex);
    const emptySetsEx: RoutineExercise = {
      ...baseEx,
      sets: baseEx.sets.map((s, idx) => ({
        ...s,
        setNumber: idx + 1,
        previousWeight: null,
        previousReps: null,
        weight: null,
        reps: null,
        rpe: null,
        completed: false,
        isPR: false,
      })),
    };
    const newBlock: SuperserieBlock = {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: emptySetsEx,
      exerciseB: null,
    };
    setSession((prev) => {
      if (prev.status !== 'ACTIVE' && prev.status !== 'RESTING') return prev;
      const blocks = [...prev.blocks, newBlock];
      return { ...prev, blocks, ...computeSessionMetrics(blocks) };
    });
  }, []);

  const setActiveBlockIndex = useCallback((index: number) => {
    setSession((prev) => {
      if (index < 0 || index >= prev.blocks.length) return prev;
      return { ...prev, activeBlockIndex: index };
    });
  }, []);

  const updateSetField = useCallback(
    (
      blockId: string,
      side: 'A' | 'B',
      setId: string,
      field: 'weight' | 'reps' | 'rpe',
      value: number | null
    ) => {
      const safeVal =
        value === null ? null : Number.isFinite(value) ? Math.max(0, value) : null;
      setSession((prev) => {
        const blocks = prev.blocks.map((blk) => {
          if (blk.id !== blockId) return blk;
          const target = side === 'A' ? blk.exerciseA : blk.exerciseB;
          if (!target) return blk;
          const updatedEx: RoutineExercise = {
            ...target,
            sets: target.sets.map((s) => (s.id === setId ? { ...s, [field]: safeVal } : s)),
          };
          return side === 'A' ? { ...blk, exerciseA: updatedEx } : { ...blk, exerciseB: updatedEx };
        });
        return { ...prev, blocks, ...computeSessionMetrics(blocks) };
      });
    },
    []
  );

  const toggleSetComplete = useCallback(
    (blockId: string, side: 'A' | 'B', setId: string): boolean => {
      let accepted = true;

      setSession((prev) => {
        let triggerRestFor: { uid: string; name: string; durationSec: number } | null = null;
        let achievedPR = false;
        let didComplete = false;

        const blocks = prev.blocks.map((blk) => {
          if (blk.id !== blockId) return blk;
          const target = side === 'A' ? blk.exerciseA : blk.exerciseB;
          if (!target) return blk;

          // Historial real de sesiones pasadas para sugeridos y detección automática de PR
          const history = user
            ? storageLayer.getExerciseHistory(user.id, target.exerciseId, target.name)
            : [];
          const lastHistorySets = history[0]?.sets || [];
          const histMaxWeight =
            history.length > 0 ? Math.max(...history.map((h) => h.maxWeight)) : 0;
          const histMaxVol =
            history.length > 0 ? Math.max(...history.map((h) => h.maxVolumeSet)) : 0;

          const updatedSets = target.sets.map((s, setIdx) => {
            if (s.id !== setId) return s;
            const nextCompleted = !s.completed;
            if (!nextCompleted) {
              return { ...s, completed: false, isPR: false, completedAt: undefined };
            }

            // Si el usuario dejó el campo vacío pero existe sugerido histórico real, lo adopta al confirmar
            const histMatch = lastHistorySets[setIdx] || lastHistorySets[lastHistorySets.length - 1];
            const finalWeight = s.weight !== null ? s.weight : histMatch ? histMatch.weight : null;
            const finalReps = s.reps !== null ? s.reps : histMatch ? histMatch.reps : null;
            const finalRpe = s.rpe !== null ? s.rpe : histMatch ? histMatch.rpe : null;

            // Si no hay dato escrito ni historial sugerido, exigir que ingrese al menos peso o reps
            if (finalWeight === null && finalReps === null) {
              accepted = false;
              return s;
            }

            const w = finalWeight ?? 0;
            const r = finalReps ?? 0;
            didComplete = true;

            const currentVol = w * r;
            const isPR =
              w > 0 &&
              r > 0 &&
              (histMaxWeight > 0
                ? w > histMaxWeight || currentVol > histMaxVol
                : true);

            if (isPR) achievedPR = true;
            triggerRestFor = {
              uid: target.uid,
              name: target.name,
              durationSec: Math.max(15, target.restTime || 60),
            };

            return {
              ...s,
              weight: finalWeight,
              reps: finalReps,
              rpe: finalRpe,
              completed: true,
              isPR,
              completedAt: Date.now(),
            };
          });

          const updatedEx: RoutineExercise = { ...target, sets: updatedSets };
          return side === 'A' ? { ...blk, exerciseA: updatedEx } : { ...blk, exerciseB: updatedEx };
        });

        if (!accepted) {
          audioEngine.play('click');
          return prev;
        }

        if (didComplete) {
          audioEngine.play(achievedPR ? 'prAchieved' : 'setComplete');
        } else {
          audioEngine.play('click');
        }

        const metrics = computeSessionMetrics(blocks);

        if (triggerRestFor) {
          const restInfo = triggerRestFor as { uid: string; name: string; durationSec: number };
          const now = Date.now();
          return {
            ...prev,
            status: 'RESTING',
            blocks,
            ...metrics,
            rest: {
              active: true,
              exerciseUid: restInfo.uid,
              exerciseName: restInfo.name,
              durationSec: restInfo.durationSec,
              endsAt: now + restInfo.durationSec * 1000,
              remainingSec: restInfo.durationSec,
              paused: false,
            },
          };
        }

        return { ...prev, blocks, ...metrics };
      });

      return accepted;
    },
    [user]
  );

  const addSetToExercise = useCallback((blockId: string, side: 'A' | 'B') => {
    audioEngine.play('click');
    setSession((prev) => {
      const blocks = prev.blocks.map((blk) => {
        if (blk.id !== blockId) return blk;
        const target = side === 'A' ? blk.exerciseA : blk.exerciseB;
        if (!target) return blk;
        const last = target.sets[target.sets.length - 1];
        const nextSet = {
          id: createUid('set'),
          setNumber: target.sets.length + 1,
          previousWeight: null,
          previousReps: null,
          // Nueva serie siempre inicia completamente vacía
          weight: null,
          reps: null,
          rpe: null,
          unit: (last?.unit || 'kg') as 'kg' | 'lb',
          completed: false,
          isPR: false,
        };
        const updatedEx = { ...target, sets: [...target.sets, nextSet] };
        return side === 'A' ? { ...blk, exerciseA: updatedEx } : { ...blk, exerciseB: updatedEx };
      });
      return { ...prev, blocks, ...computeSessionMetrics(blocks) };
    });
  }, []);

  const removeLastSetFromExercise = useCallback((blockId: string, side: 'A' | 'B') => {
    audioEngine.play('click');
    setSession((prev) => {
      const blocks = prev.blocks.map((blk) => {
        if (blk.id !== blockId) return blk;
        const target = side === 'A' ? blk.exerciseA : blk.exerciseB;
        if (!target || target.sets.length <= 1) return blk;
        const updatedEx = { ...target, sets: target.sets.slice(0, -1) };
        return side === 'A' ? { ...blk, exerciseA: updatedEx } : { ...blk, exerciseB: updatedEx };
      });
      return { ...prev, blocks, ...computeSessionMetrics(blocks) };
    });
  }, []);

  const updateExerciseRestTime = useCallback(
    (blockId: string, side: 'A' | 'B', restTime: number) => {
      const safe = Math.max(15, Math.min(300, Math.round(restTime)));
      setSession((prev) => ({
        ...prev,
        blocks: prev.blocks.map((blk) => {
          if (blk.id !== blockId) return blk;
          const target = side === 'A' ? blk.exerciseA : blk.exerciseB;
          if (!target) return blk;
          const updatedEx = { ...target, restTime: safe };
          return side === 'A' ? { ...blk, exerciseA: updatedEx } : { ...blk, exerciseB: updatedEx };
        }),
      }));
    },
    []
  );

  const updateExerciseNotes = useCallback((blockId: string, side: 'A' | 'B', notes: string) => {
    setSession((prev) => ({
      ...prev,
      blocks: prev.blocks.map((blk) => {
        if (blk.id !== blockId) return blk;
        const target = side === 'A' ? blk.exerciseA : blk.exerciseB;
        if (!target) return blk;
        const updatedEx = { ...target, notes };
        return side === 'A' ? { ...blk, exerciseA: updatedEx } : { ...blk, exerciseB: updatedEx };
      }),
    }));
  }, []);

  const replaceSessionExercise = useCallback(
    (blockId: string, side: 'A' | 'B', replacement: CatalogExercise) => {
      audioEngine.play('click');
      setSession((prev) => {
        const blocks = prev.blocks.map((blk) => {
          if (blk.id !== blockId) return blk;
          const current = side === 'A' ? blk.exerciseA : blk.exerciseB;
          const nextEx = catalogToRoutineExercise(replacement, {
            sets: current?.sets.length || 3,
            weight: 0,
            reps: 0,
            restTime: current?.restTime || 75,
          });
          nextEx.sets = nextEx.sets.map((s, idx) => ({
            ...s,
            setNumber: idx + 1,
            previousWeight: null,
            previousReps: null,
            weight: null,
            reps: null,
            rpe: null,
            completed: false,
            isPR: false,
          }));
          return side === 'A' ? { ...blk, exerciseA: nextEx } : { ...blk, exerciseB: nextEx };
        });
        return { ...prev, blocks, ...computeSessionMetrics(blocks) };
      });
    },
    []
  );

  const reorderSessionBlocks = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    setSession((prev) => {
      if (fromIndex >= prev.blocks.length || toIndex >= prev.blocks.length) return prev;
      const updated = [...prev.blocks];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return { ...prev, blocks: updated, activeBlockIndex: toIndex };
    });
  }, []);

  const adjustRestTimer = useCallback((deltaSec: number) => {
    audioEngine.play('click');
    setSession((prev) => {
      if (!prev.rest) return prev;
      const nextRemaining = Math.max(5, prev.rest.remainingSec + deltaSec);
      return {
        ...prev,
        rest: {
          ...prev.rest,
          remainingSec: nextRemaining,
          endsAt: Date.now() + nextRemaining * 1000,
        },
      };
    });
  }, []);

  const toggleRestPause = useCallback(() => {
    audioEngine.play('click');
    setSession((prev) => {
      if (!prev.rest) return prev;
      const nextPaused = !prev.rest.paused;
      return {
        ...prev,
        rest: {
          ...prev.rest,
          paused: nextPaused,
          endsAt: nextPaused ? prev.rest.endsAt : Date.now() + prev.rest.remainingSec * 1000,
        },
      };
    });
  }, []);

  const skipRestTimer = useCallback(() => {
    audioEngine.play('click');
    setSession((prev) => ({
      ...prev,
      status: prev.status === 'RESTING' ? 'ACTIVE' : prev.status,
      rest: null,
    }));
  }, []);

  const finishSession = useCallback((): WorkoutLog | null => {
    if (!session.routineId) return null;
    const finishedAt = Date.now();
    const durationSec = Math.max(
      1,
      session.isPaused
        ? session.accumulatedSec
        : session.startedAt
        ? session.accumulatedSec + Math.floor((finishedAt - session.startedAt) / 1000)
        : session.elapsedSec
    );
    const metrics = computeSessionMetrics(session.blocks);
    const musclesWorked = computeMusclesWorked(session.blocks);

    const finishedDate = new Date(finishedAt);
    const localIsoDate = `${finishedDate.getFullYear()}-${String(finishedDate.getMonth() + 1).padStart(2, '0')}-${String(finishedDate.getDate()).padStart(2, '0')}`;

    const log: WorkoutLog = {
      id: createUid('log'),
      routineId: session.routineId,
      routineTitle: session.routineTitle,
      focusCategory: session.focusCategory,
      date: localIsoDate,
      startedAt: session.startedAt || finishedAt - durationSec * 1000,
      finishedAt,
      durationSec,
      totalVolumeKg: metrics.totalVolumeKg,
      completedSets: metrics.completedSetsCount,
      totalSets: metrics.totalSetsCount,
      prCount: metrics.prCount,
      musclesWorked,
      blocksSnapshot: session.blocks,
    };

    if (user) {
      const updatedLogs = [log, ...workoutLogs];
      storageLayer.saveWorkoutLogs(user.id, updatedLogs);
      setWorkoutLogs(updatedLogs);
      if (user.isFirebase) {
        void firestoreService.saveWorkoutLog(user.id, log);
      }
    }

    audioEngine.play('sessionComplete');
    setSession((prev) => ({
      ...prev,
      status: 'COMPLETED',
      elapsedSec: durationSec,
      rest: null,
      ...metrics,
      lastCompletedLog: log,
    }));

    return log;
  }, [session, user, workoutLogs]);

  const dismissCompletedSummary = useCallback(() => {
    setSession(INITIAL_SESSION);
  }, []);

  const cancelSession = useCallback(() => {
    audioEngine.play('click');
    setSession(INITIAL_SESSION);
  }, []);

  const getExerciseHistory = useCallback(
    (exerciseId: string, exerciseName: string): ExerciseHistoryEntry[] => {
      if (!user) return [];
      return storageLayer.getExerciseHistory(user.id, exerciseId, exerciseName);
    },
    [user]
  );

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      workoutLogs,
      startSession,
      toggleSessionPause,
      addExerciseToActiveSession,
      setActiveBlockIndex,
      updateSetField,
      toggleSetComplete,
      addSetToExercise,
      removeLastSetFromExercise,
      updateExerciseRestTime,
      updateExerciseNotes,
      replaceSessionExercise,
      reorderSessionBlocks,
      adjustRestTimer,
      toggleRestPause,
      skipRestTimer,
      finishSession,
      dismissCompletedSummary,
      cancelSession,
      getExerciseHistory,
    }),
    [
      session,
      workoutLogs,
      startSession,
      toggleSessionPause,
      addExerciseToActiveSession,
      setActiveBlockIndex,
      updateSetField,
      toggleSetComplete,
      addSetToExercise,
      removeLastSetFromExercise,
      updateExerciseRestTime,
      updateExerciseNotes,
      replaceSessionExercise,
      reorderSessionBlocks,
      adjustRestTimer,
      toggleRestPause,
      skipRestTimer,
      finishSession,
      dismissCompletedSummary,
      cancelSession,
      getExerciseHistory,
    ]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de SessionProvider');
  return ctx;
}
