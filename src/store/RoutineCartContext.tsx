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
  type Routine,
  type RoutineExercise,
  type SuperserieBlock,
} from '../core/types';
import { createDefaultSets, createUid } from '../core/storage/storage';
import { audioEngine } from '../core/audio/audioEngine';
import { useAuth } from './AuthContext';
import { useRoutines } from './RoutineContext';

export interface CartExerciseConfig {
  uid: string;
  exercise: CatalogExercise;
  setsCount: number;
  targetReps: number;
  targetWeight: number;
  restTime: number;
}

export interface CartBlock {
  id: string;
  isSuperserie: boolean;
  exerciseA: CartExerciseConfig;
  exerciseB?: CartExerciseConfig | null;
}

interface RoutineCartContextValue {
  blocks: CartBlock[];
  totalExercisesCount: number;
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addExercise: (ex: CatalogExercise) => void;
  getExerciseCountInCart: (exerciseId: string) => number;
  removeBlock: (blockId: string) => void;
  moveBlock: (fromIndex: number, toIndex: number) => void;
  linkWithNextAsSuperserie: (index: number) => void;
  unlinkSuperserie: (blockId: string) => void;
  updateBlockConfig: (
    blockId: string,
    side: 'A' | 'B',
    patch: Partial<Pick<CartExerciseConfig, 'setsCount' | 'targetReps' | 'targetWeight' | 'restTime'>>
  ) => void;
  clearCart: () => void;
  saveAsNewRoutine: (meta: {
    title: string;
    gymName: string;
    description: string;
  }) => string | null;
  appendToExistingRoutine: (routineId: string) => string | null;
}

const RoutineCartContext = createContext<RoutineCartContextValue | null>(null);

function cartStorageKey(userId: string): string {
  return `gym_rutine_v2::user::${userId}::routine_cart`;
}

function toRoutineExercise(cfg: CartExerciseConfig): RoutineExercise {
  const ex = cfg.exercise;
  return {
    uid: createUid('rex'),
    exerciseId: ex.id,
    name: ex.name,
    englishName: ex.englishName,
    muscleGroup: ex.muscleGroup || 'General',
    primaryMuscles: ex.muscles?.length ? ex.muscles : [ex.muscleGroup || 'General'],
    equipment: ex.equipment || 'Peso corporal',
    image: ex.hdImage || ex.image || null,
    videoUrl: ex.videoUrl || null,
    detailUrl: ex.detailUrl,
    restTime: cfg.restTime,
    notes: '',
    sets: createDefaultSets(cfg.setsCount, cfg.targetWeight, cfg.targetReps, 8),
  };
}

function toSuperserieBlocks(cartBlocks: CartBlock[]): SuperserieBlock[] {
  return cartBlocks.map((blk) => ({
    id: createUid('blk'),
    isSuperserie: blk.isSuperserie && Boolean(blk.exerciseB),
    exerciseA: toRoutineExercise(blk.exerciseA),
    exerciseB: blk.isSuperserie && blk.exerciseB ? toRoutineExercise(blk.exerciseB) : null,
  }));
}

export const RoutineCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { saveRoutine, getRoutineById } = useRoutines();

  const [blocks, setBlocks] = useState<CartBlock[]>([]);
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  // Cargar carrito persistente aislado por usuario
  useEffect(() => {
    if (!user) {
      setBlocks([]);
      setDrawerOpen(false);
      return;
    }
    try {
      const raw = localStorage.getItem(cartStorageKey(user.id));
      if (raw) {
        const parsed = JSON.parse(raw) as CartBlock[];
        if (Array.isArray(parsed)) {
          setBlocks(parsed);
          return;
        }
      }
    } catch {
      // Ignorar datos corruptos
    }
    setBlocks([]);
  }, [user]);

  const persistBlocks = useCallback(
    (updater: (prev: CartBlock[]) => CartBlock[]) => {
      setBlocks((prev) => {
        const next = updater(prev);
        if (user) {
          try {
            localStorage.setItem(cartStorageKey(user.id), JSON.stringify(next));
          } catch {
            // Ignorar cuota
          }
        }
        return next;
      });
    },
    [user]
  );

  const addExercise = useCallback(
    (ex: CatalogExercise) => {
      audioEngine.play('setComplete');
      const newCfg: CartExerciseConfig = {
        uid: createUid('ce'),
        exercise: ex,
        setsCount: ex.default_sets || 3,
        targetReps: ex.default_reps || 10,
        targetWeight: 40,
        restTime: ex.default_rest || 75,
      };
      persistBlocks((prev) => [
        ...prev,
        {
          id: createUid('cblk'),
          isSuperserie: false,
          exerciseA: newCfg,
          exerciseB: null,
        },
      ]);
    },
    [persistBlocks]
  );

  const getExerciseCountInCart = useCallback(
    (exerciseId: string): number => {
      let count = 0;
      for (const blk of blocks) {
        if (blk.exerciseA.exercise.id === exerciseId) count += 1;
        if (blk.isSuperserie && blk.exerciseB?.exercise.id === exerciseId) count += 1;
      }
      return count;
    },
    [blocks]
  );

  const removeBlock = useCallback(
    (blockId: string) => {
      audioEngine.play('click');
      persistBlocks((prev) => prev.filter((b) => b.id !== blockId));
    },
    [persistBlocks]
  );

  const moveBlock = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      audioEngine.play('click');
      persistBlocks((prev) => {
        if (fromIndex >= prev.length || toIndex >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
    },
    [persistBlocks]
  );

  const linkWithNextAsSuperserie = useCallback(
    (index: number) => {
      audioEngine.play('click');
      persistBlocks((prev) => {
        const curr = prev[index];
        const nextBlk = prev[index + 1];
        if (!curr || !nextBlk || curr.isSuperserie || nextBlk.isSuperserie) return prev;

        const merged: CartBlock = {
          id: curr.id,
          isSuperserie: true,
          exerciseA: curr.exerciseA,
          exerciseB: {
            ...nextBlk.exerciseA,
            setsCount: curr.exerciseA.setsCount,
          },
        };
        return [...prev.slice(0, index), merged, ...prev.slice(index + 2)];
      });
    },
    [persistBlocks]
  );

  const unlinkSuperserie = useCallback(
    (blockId: string) => {
      audioEngine.play('click');
      persistBlocks((prev) => {
        const idx = prev.findIndex((b) => b.id === blockId);
        if (idx === -1) return prev;
        const target = prev[idx];
        if (!target.isSuperserie || !target.exerciseB) return prev;

        const blockA: CartBlock = {
          id: target.id,
          isSuperserie: false,
          exerciseA: target.exerciseA,
          exerciseB: null,
        };
        const blockB: CartBlock = {
          id: createUid('cblk'),
          isSuperserie: false,
          exerciseA: target.exerciseB,
          exerciseB: null,
        };
        return [...prev.slice(0, idx), blockA, blockB, ...prev.slice(idx + 1)];
      });
    },
    [persistBlocks]
  );

  const updateBlockConfig = useCallback(
    (
      blockId: string,
      side: 'A' | 'B',
      patch: Partial<Pick<CartExerciseConfig, 'setsCount' | 'targetReps' | 'targetWeight' | 'restTime'>>
    ) => {
      persistBlocks((prev) =>
        prev.map((blk) => {
          if (blk.id !== blockId) return blk;
          if (side === 'A') {
            return { ...blk, exerciseA: { ...blk.exerciseA, ...patch } };
          }
          if (!blk.exerciseB) return blk;
          return { ...blk, exerciseB: { ...blk.exerciseB, ...patch } };
        })
      );
    },
    [persistBlocks]
  );

  const clearCart = useCallback(() => {
    audioEngine.play('click');
    persistBlocks(() => []);
    setDrawerOpen(false);
  }, [persistBlocks]);

  const saveAsNewRoutine = useCallback(
    (meta: {
      title: string;
      gymName: string;
      description: string;
    }): string | null => {
      if (blocks.length === 0) return null;
      const now = new Date().toISOString();
      const builtBlocks = toSuperserieBlocks(blocks);
      const analysis = analyzeRoutineFocus(flattenRoutineBlocks(builtBlocks));
      const newRoutine: Routine = {
        id: createUid('routine'),
        title: meta.title.trim() || 'Nueva Rutina',
        focusCategory: analysis.focusCategory,
        category: analysis.label,
        gymName: meta.gymName.trim() || 'Estudio Principal',
        description: meta.description.trim(),
        createdAt: now,
        updatedAt: now,
        blocks: builtBlocks,
      };
      saveRoutine(newRoutine);
      audioEngine.play('sessionComplete');
      persistBlocks(() => []);
      setDrawerOpen(false);
      return newRoutine.id;
    },
    [blocks, saveRoutine, persistBlocks]
  );

  const appendToExistingRoutine = useCallback(
    (routineId: string): string | null => {
      if (blocks.length === 0) return null;
      const existing = getRoutineById(routineId);
      if (!existing) return null;

      const updated: Routine = {
        ...existing,
        updatedAt: new Date().toISOString(),
        blocks: [...existing.blocks, ...toSuperserieBlocks(blocks)],
      };
      saveRoutine(updated);
      audioEngine.play('sessionComplete');
      persistBlocks(() => []);
      setDrawerOpen(false);
      return updated.id;
    },
    [blocks, getRoutineById, saveRoutine, persistBlocks]
  );

  const totalExercisesCount = useMemo(
    () => blocks.reduce((acc, blk) => acc + (blk.isSuperserie && blk.exerciseB ? 2 : 1), 0),
    [blocks]
  );

  const value = useMemo<RoutineCartContextValue>(
    () => ({
      blocks,
      totalExercisesCount,
      isDrawerOpen,
      setDrawerOpen,
      addExercise,
      getExerciseCountInCart,
      removeBlock,
      moveBlock,
      linkWithNextAsSuperserie,
      unlinkSuperserie,
      updateBlockConfig,
      clearCart,
      saveAsNewRoutine,
      appendToExistingRoutine,
    }),
    [
      blocks,
      totalExercisesCount,
      isDrawerOpen,
      addExercise,
      getExerciseCountInCart,
      removeBlock,
      moveBlock,
      linkWithNextAsSuperserie,
      unlinkSuperserie,
      updateBlockConfig,
      clearCart,
      saveAsNewRoutine,
      appendToExistingRoutine,
    ]
  );

  return <RoutineCartContext.Provider value={value}>{children}</RoutineCartContext.Provider>;
};

export function useRoutineCart(): RoutineCartContextValue {
  const ctx = useContext(RoutineCartContext);
  if (!ctx) throw new Error('useRoutineCart debe usarse dentro de RoutineCartProvider');
  return ctx;
}
