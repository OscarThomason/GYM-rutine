// Interfaces estrictas de dominio para GYM-RUTINE
import type { RoutineFocusType } from './focusCategories';
export type {
  FocusCategoryId,
  FocusCategoryDefinition,
  RoutineFocusType,
  RoutineFocusAnalysis,
} from './focusCategories';
export {
  FOCUS_CATEGORIES,
  getFocusCategoryById,
  resolveFocusCategory,
  flattenRoutineBlocks,
  analyzeRoutineFocus,
} from './focusCategories';

export type AppView =
  | 'routines'
  | 'routine-detail'
  | 'builder'
  | 'catalog'
  | 'history'
  | 'profile';

export type SessionStatus = 'IDLE' | 'ACTIVE' | 'RESTING' | 'COMPLETED';

export type WeightUnit = 'kg' | 'lb';

export interface CatalogExercise {
  id: string;
  name: string;
  name_es?: string;
  englishName?: string;
  muscleGroup: string;
  muscle_group?: string;
  muscles: string[];
  primaryMuscles?: string[];
  category: string;
  equipment: string;
  equipments?: string[];
  image: string | null;
  hdImage?: string | null;
  frame1?: string | null;
  frame2?: string | null;
  videoUrl?: string | null;
  mediaUrl?: string | null;
  stills?: string[];
  detailUrl?: string;
  description?: string;
  instructions?: string[];
  tips?: string[];
  tags?: string[];
  default_sets?: number;
  default_reps?: number;
  default_rest?: number;
}

export interface SetEntry {
  id: string;
  setNumber: number;
  previousWeight?: number | null;
  previousReps?: number | null;
  weight: number | null;
  reps: number | null;
  rpe: number | null;
  unit: WeightUnit;
  completed: boolean;
  isPR?: boolean;
  completedAt?: number;
}

export interface RoutineExercise {
  uid: string;
  exerciseId: string;
  name: string;
  englishName?: string;
  muscleGroup: string;
  primaryMuscles: string[];
  equipment: string;
  image?: string | null;
  videoUrl?: string | null;
  detailUrl?: string;
  restTime: number;
  notes: string;
  sets: SetEntry[];
}

export interface SuperserieBlock {
  id: string;
  isSuperserie: boolean;
  exerciseA: RoutineExercise;
  exerciseB?: RoutineExercise | null;
}

export type RoutineVisibility = 'public' | 'private';

export interface Routine {
  id: string;
  title: string;
  description: string;
  focusCategory: RoutineFocusType;
  category: string;
  gymName: string;
  createdAt: string;
  updatedAt: string;
  isFavorite?: boolean;
  visibility?: RoutineVisibility;
  blocks: SuperserieBlock[];
}

export interface SessionRestState {
  active: boolean;
  exerciseUid: string;
  exerciseName: string;
  durationSec: number;
  endsAt: number;
  remainingSec: number;
  paused: boolean;
}

export interface SessionState {
  status: SessionStatus;
  isPaused: boolean;
  routineId: string | null;
  routineTitle: string;
  focusCategory: RoutineFocusType;
  blocks: SuperserieBlock[];
  activeBlockIndex: number;
  startedAt: number | null;
  accumulatedSec: number;
  elapsedSec: number;
  rest: SessionRestState | null;
  totalVolumeKg: number;
  completedSetsCount: number;
  totalSetsCount: number;
  prCount: number;
  lastCompletedLog: WorkoutLog | null;
}

export interface ExerciseHistoryEntry {
  date: string;
  routineTitle: string;
  sets: Array<{
    weight: number;
    reps: number;
    rpe: number;
    isPR?: boolean;
  }>;
  maxWeight: number;
  maxVolumeSet: number;
}

export interface WorkoutLog {
  id: string;
  routineId: string;
  routineTitle: string;
  focusCategory?: RoutineFocusType;
  date: string; // YYYY-MM-DD
  startedAt: number;
  finishedAt: number;
  durationSec: number;
  totalVolumeKg: number;
  completedSets: number;
  totalSets: number;
  prCount: number;
  musclesWorked: Record<string, number>;
  blocksSnapshot: SuperserieBlock[];
}

export interface BodyMeasurements {
  neck: number;
  shoulders: number;
  chest: number;
  arm_left: number;
  forearm_left: number;
  waist: number;
  hips: number;
  thigh_left: number;
  calf_left: number;
  back: number;
}

export interface UserProfile {
  username: string;
  displayName: string;
  email?: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  authProvider?: 'local' | 'google';
  gymName: string;
  weightKg: number;
  heightCm: number;
  weeklyGoal?: number | null;
  measurements: BodyMeasurements;
}

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  avatarUrl?: string | null;
  authProvider?: 'local' | 'google';
  isFirebase?: boolean;
  createdAt: string;
}

export interface PersistedEnvelope<T> {
  schemaVersion: number;
  updatedAt: number;
  data: T;
}
