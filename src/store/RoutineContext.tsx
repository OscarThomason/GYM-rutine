import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  analyzeRoutineFocus,
  flattenRoutineBlocks,
  type CatalogExercise,
  type Routine,
  type RoutineVisibility,
  type SuperserieBlock,
} from '../core/types';
import {
  CATALOG_EXERCISES,
  catalogToRoutineExercise,
  createUid,
  storageLayer,
} from '../core/storage/storage';
import { firestoreService } from '../core/firebase/firestoreService';
import { useAuth } from './AuthContext';

interface RoutineContextValue {
  routines: Routine[];
  catalog: CatalogExercise[];
  searchCatalog: (query: string, muscle: string, equipment: string) => CatalogExercise[];
  saveRoutine: (routine: Routine) => void;
  deleteRoutine: (routineId: string) => void;
  reorderRoutines: (fromIndex: number, toIndex: number) => void;
  reorderRoutineBlocks: (routineId: string, fromIndex: number, toIndex: number) => void;
  addCatalogExerciseToRoutine: (routineId: string, ex: CatalogExercise) => void;
  replaceExerciseInRoutine: (
    routineId: string,
    blockId: string,
    side: 'A' | 'B',
    replacement: CatalogExercise
  ) => void;
  toggleFavoriteRoutine: (routineId: string, defaultVisibility?: RoutineVisibility) => void;
  setRoutineVisibility: (routineId: string, visibility: RoutineVisibility) => void;
  getRoutineById: (routineId: string) => Routine | undefined;
}

const RoutineContext = createContext<RoutineContextValue | null>(null);

export const RoutineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [routines, setRoutines] = useState<Routine[]>([]);

  useEffect(() => {
    if (!user) {
      setRoutines([]);
      return;
    }
    const localRoutines = storageLayer.getRoutines(user.id);
    setRoutines(localRoutines);

    if (!user.isFirebase) return;
    const unsub = firestoreService.subscribeUserRoutines(user.id, localRoutines, (remoteRoutines) => {
      storageLayer.saveRoutines(user.id, remoteRoutines);
      setRoutines(remoteRoutines);
    });
    return () => unsub();
  }, [user]);

  const persist = useCallback(
    (next: Routine[]) => {
      if (user) {
        storageLayer.saveRoutines(user.id, next);
        if (user.isFirebase) {
          void firestoreService.saveUserRoutines(user.id, next);
        }
      }
    },
    [user]
  );

  const syncRoutineFocus = (routine: Routine): Routine => {
    const analysis = analyzeRoutineFocus(flattenRoutineBlocks(routine.blocks));
    return {
      ...routine,
      focusCategory: analysis.focusCategory,
      category: analysis.label,
      updatedAt: new Date().toISOString(),
    };
  };

  const saveRoutine = useCallback(
    (routine: Routine) => {
      setRoutines((prev) => {
        const exists = prev.some((r) => r.id === routine.id);
        const stamped = syncRoutineFocus(routine);
        const next = exists
          ? prev.map((r) => (r.id === routine.id ? stamped : r))
          : [stamped, ...prev];
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const deleteRoutine = useCallback(
    (routineId: string) => {
      setRoutines((prev) => {
        const next = prev.filter((r) => r.id !== routineId);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const reorderRoutines = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      setRoutines((prev) => {
        if (fromIndex >= prev.length || toIndex >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const reorderRoutineBlocks = useCallback(
    (routineId: string, fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      setRoutines((prev) => {
        const next = prev.map((r) => {
          if (r.id !== routineId) return r;
          const updatedBlocks = [...r.blocks];
          if (fromIndex >= updatedBlocks.length || toIndex >= updatedBlocks.length) return r;
          const [moved] = updatedBlocks.splice(fromIndex, 1);
          updatedBlocks.splice(toIndex, 0, moved);
          return { ...r, blocks: updatedBlocks, updatedAt: new Date().toISOString() };
        });
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const addCatalogExerciseToRoutine = useCallback(
    (routineId: string, ex: CatalogExercise) => {
      const newBlock: SuperserieBlock = {
        id: createUid('blk'),
        isSuperserie: false,
        exerciseA: catalogToRoutineExercise(ex),
        exerciseB: null,
      };
      setRoutines((prev) => {
        const next = prev.map((r) =>
          r.id === routineId
            ? syncRoutineFocus({ ...r, blocks: [...r.blocks, newBlock] })
            : r
        );
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const replaceExerciseInRoutine = useCallback(
    (routineId: string, blockId: string, side: 'A' | 'B', replacement: CatalogExercise) => {
      setRoutines((prev) => {
        const next = prev.map((r) => {
          if (r.id !== routineId) return r;
          const nextBlocks = r.blocks.map((blk) => {
            if (blk.id !== blockId) return blk;
            const current = side === 'A' ? blk.exerciseA : blk.exerciseB;
            const nextEx = catalogToRoutineExercise(replacement, {
              sets: current?.sets.length || 3,
              weight: current?.sets[0]?.weight ?? 40,
              reps: current?.sets[0]?.reps ?? 10,
              restTime: current?.restTime || 75,
            });
            return side === 'A'
              ? { ...blk, exerciseA: nextEx }
              : { ...blk, exerciseB: nextEx };
          });
          return syncRoutineFocus({ ...r, blocks: nextBlocks });
        });
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const searchCatalog = useCallback(
    (query: string, muscle: string, equipment: string): CatalogExercise[] => {
      const q = query.trim().toLowerCase();
      const m = muscle.toLowerCase();
      const eq = equipment.toLowerCase();

      return CATALOG_EXERCISES.filter((ex) => {
        const matchQuery =
          !q ||
          ex.name.toLowerCase().includes(q) ||
          (ex.englishName && ex.englishName.toLowerCase().includes(q)) ||
          ex.equipment.toLowerCase().includes(q) ||
          ex.muscles.some((item) => item.toLowerCase().includes(q));

        const matchMuscle =
          m === 'all' ||
          ex.muscleGroup.toLowerCase() === m ||
          ex.muscles.some((item) => item.toLowerCase() === m);

        const matchEquip =
          eq === 'all' ||
          ex.equipment.toLowerCase().includes(eq) ||
          (ex.equipments || []).some((item) => item.toLowerCase().includes(eq));

        return matchQuery && matchMuscle && matchEquip;
      });
    },
    []
  );

  const toggleFavoriteRoutine = useCallback(
    (routineId: string, defaultVisibility: RoutineVisibility = 'private') => {
      setRoutines((prev) => {
        const next = prev.map((r) => {
          if (r.id !== routineId) return r;
          const nextFav = !r.isFavorite;
          return {
            ...r,
            isFavorite: nextFav,
            visibility: r.visibility || defaultVisibility,
            updatedAt: new Date().toISOString(),
          };
        });
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const setRoutineVisibility = useCallback(
    (routineId: string, visibility: RoutineVisibility) => {
      setRoutines((prev) => {
        const next = prev.map((r) =>
          r.id === routineId
            ? {
                ...r,
                isFavorite: true,
                visibility,
                updatedAt: new Date().toISOString(),
              }
            : r
        );
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const getRoutineById = useCallback(
    (routineId: string) => routines.find((r) => r.id === routineId),
    [routines]
  );

  const value = useMemo<RoutineContextValue>(
    () => ({
      routines,
      catalog: CATALOG_EXERCISES,
      searchCatalog,
      saveRoutine,
      deleteRoutine,
      reorderRoutines,
      reorderRoutineBlocks,
      addCatalogExerciseToRoutine,
      replaceExerciseInRoutine,
      toggleFavoriteRoutine,
      setRoutineVisibility,
      getRoutineById,
    }),
    [
      routines,
      searchCatalog,
      saveRoutine,
      deleteRoutine,
      reorderRoutines,
      reorderRoutineBlocks,
      addCatalogExerciseToRoutine,
      replaceExerciseInRoutine,
      toggleFavoriteRoutine,
      setRoutineVisibility,
      getRoutineById,
    ]
  );

  void persist;

  return <RoutineContext.Provider value={value}>{children}</RoutineContext.Provider>;
};

export function useRoutines(): RoutineContextValue {
  const ctx = useContext(RoutineContext);
  if (!ctx) throw new Error('useRoutines debe usarse dentro de RoutineProvider');
  return ctx;
}
