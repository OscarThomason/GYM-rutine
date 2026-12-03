import {
  analyzeRoutineFocus,
  flattenRoutineBlocks,
  type AuthUser,
  type CatalogExercise,
  type ExerciseHistoryEntry,
  type PersistedEnvelope,
  type Routine,
  type RoutineExercise,
  type SetEntry,
  type SuperserieBlock,
  type UserProfile,
  type WorkoutLog,
} from '../types';
import rawExercises from '../../data/exercises.json';

export const SCHEMA_VERSION = 2;
const PREFIX = 'gym_rutine_v2';
const AUTH_USERS_KEY = `${PREFIX}::auth_users`;
const AUTH_SESSION_KEY = `${PREFIX}::auth_session`;

export const CATALOG_EXERCISES: CatalogExercise[] = rawExercises as CatalogExercise[];

function normalizeText(value = ''): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findCatalogExercise(idOrName: string, muscleHint?: string): CatalogExercise | undefined {
  if (!idOrName) return undefined;

  // 1. Coincidencia exacta por ID
  const exactId = CATALOG_EXERCISES.find((e) => e.id === idOrName);
  if (exactId) return exactId;

  const normNeedle = normalizeText(idOrName);
  const normMuscle = normalizeText(muscleHint || '');

  // Alias comunes hacia nombres reales en SmartWorkout
  const aliasMap: Record<string, string> = {
    'remo con barra': 'remo-con-barra-inclinado',
    'hip thrust': 'elevacion-de-cadera-con-barra',
    'hip thrust con barra': 'elevacion-de-cadera-con-barra',
    'dominadas pronas': 'dominadas',
    'crunch en polea': 'crunch-abdominal-con-cable-de-rodillas',
    'crunch en polea alta': 'crunch-abdominal-con-cable-de-rodillas',
    'press militar': 'press-militar-con-barra',
    'elevaciones laterales': 'elevacion-lateral-con-mancuernas',
    'extension de triceps': 'extension-de-triceps-en-polea-alta',
    'extension de triceps en polea': 'extension-de-triceps-en-polea-alta',
  };
  if (aliasMap[normNeedle]) {
    const byAlias = CATALOG_EXERCISES.find((e) => e.id === aliasMap[normNeedle]);
    if (byAlias) return byAlias;
  }

  // 2. Coincidencia exacta por nombre normalizado
  const exactName = CATALOG_EXERCISES.find((e) => normalizeText(e.name) === normNeedle);
  if (exactName) return exactName;

  // 3. Coincidencia parcial priorizando ejercicios con imagen real
  const withImg = CATALOG_EXERCISES.filter((e) => Boolean(e.hdImage || e.image));
  const partialHit =
    withImg.find((e) => normalizeText(e.name).includes(normNeedle)) ||
    CATALOG_EXERCISES.find((e) => normalizeText(e.name).includes(normNeedle));
  if (partialHit) return partialHit;

  // 4. Coincidencia por palabras clave (al menos 2 tokens o 1 si es corto)
  const tokens = normNeedle.split(' ').filter((t) => t.length > 2);
  if (tokens.length > 0) {
    let best: CatalogExercise | undefined;
    let bestScore = 0;
    for (const ex of withImg) {
      const hay = normalizeText(`${ex.name} ${ex.englishName || ''} ${ex.equipment}`);
      let score = 0;
      for (const tk of tokens) {
        if (hay.includes(tk)) score += 2;
      }
      if (normMuscle && normalizeText(ex.muscleGroup).includes(normMuscle)) {
        score += 1;
      }
      if (score > bestScore && score >= Math.min(2, tokens.length * 2)) {
        bestScore = score;
        best = ex;
      }
    }
    if (best) return best;
  }

  return undefined;
}

export function hydrateRoutineExerciseMedia(ex: RoutineExercise): { exercise: RoutineExercise; changed: boolean } {
  // Purgar cualquier URL externa heredada con fotografías de personas y usar solo renders anatómicos locales
  const hasExternalUrl = Boolean(ex.image && /^https?:\/\//i.test(ex.image));
  const hasLocalAnatomical = Boolean(ex.image && ex.image.includes('muscles/'));
  if (hasLocalAnatomical && !hasExternalUrl && !ex.videoUrl) {
    return { exercise: ex, changed: false };
  }

  const matched =
    findCatalogExercise(ex.exerciseId, ex.muscleGroup) ||
    findCatalogExercise(ex.name, ex.muscleGroup);

  const fallbackLocal = matched?.hdImage || matched?.image || 'muscles/full-body-map.png';

  return {
    changed: true,
    exercise: {
      ...ex,
      exerciseId: matched?.id || ex.exerciseId,
      image: fallbackLocal,
      videoUrl: null,
      detailUrl: ex.detailUrl || matched?.detailUrl,
    },
  };
}

export function createUid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultSets(count = 3, weight = 40, reps = 10, rpe = 8): SetEntry[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: createUid('set'),
    setNumber: idx + 1,
    previousWeight: weight,
    previousReps: reps,
    weight,
    reps,
    rpe,
    unit: 'kg',
    completed: false,
    isPR: false,
  }));
}

export function catalogToRoutineExercise(
  ex: CatalogExercise,
  defaults?: { sets?: number; weight?: number; reps?: number; restTime?: number }
): RoutineExercise {
  return {
    uid: createUid('rex'),
    exerciseId: ex.id,
    name: ex.name,
    englishName: ex.englishName,
    muscleGroup: ex.muscleGroup || 'General',
    primaryMuscles: ex.muscles && ex.muscles.length > 0 ? ex.muscles : [ex.muscleGroup || 'General'],
    equipment: ex.equipment || 'Peso corporal',
    image: ex.hdImage || ex.image || null,
    videoUrl: ex.videoUrl || null,
    detailUrl: ex.detailUrl,
    restTime: defaults?.restTime ?? ex.default_rest ?? 75,
    notes: '',
    sets: createDefaultSets(
      defaults?.sets ?? ex.default_sets ?? 3,
      defaults?.weight ?? 40,
      defaults?.reps ?? ex.default_reps ?? 10,
      8
    ),
  };
}

function buildSeedExercise(
  query: string,
  fallbackName: string,
  muscleGroup: string,
  equipment: string,
  sets: number,
  weight: number,
  reps: number,
  restTime: number
): RoutineExercise {
  const found = findCatalogExercise(query);
  if (found) {
    return catalogToRoutineExercise(found, { sets, weight, reps, restTime });
  }
  return {
    uid: createUid('rex'),
    exerciseId: query,
    name: fallbackName,
    muscleGroup,
    primaryMuscles: [muscleGroup],
    equipment,
    image: null,
    videoUrl: null,
    restTime,
    notes: '',
    sets: createDefaultSets(sets, weight, reps, 8),
  };
}

export function createSeedRoutines(): Routine[] {
  const now = new Date().toISOString();

  const pushBlocks: SuperserieBlock[] = [
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('press-de-banca', 'Press de banca con barra', 'Pecho', 'Barra', 4, 80, 8, 90),
    },
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('press-inclinado-con-mancuernas', 'Press inclinado con mancuernas', 'Pecho', 'Mancuernas', 3, 28, 10, 75),
    },
    {
      id: createUid('blk'),
      isSuperserie: true,
      exerciseA: buildSeedExercise('elevacion-lateral-con-mancuernas', 'Elevaciones laterales con mancuernas', 'Hombros', 'Mancuernas', 3, 12, 14, 60),
      exerciseB: buildSeedExercise('extension-de-triceps-en-polea-alta', 'Extensión de tríceps en polea alta', 'Tríceps', 'Polea', 3, 25, 12, 60),
    },
  ];

  const pullBlocks: SuperserieBlock[] = [
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('dominadas', 'Dominadas', 'Espalda', 'Barra de dominadas', 4, 75, 8, 90),
    },
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('remo-con-barra-inclinado', 'Remo con barra inclinado', 'Espalda', 'Barra', 4, 70, 10, 90),
    },
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('curl-de-biceps-con-barra', 'Curl de bíceps con barra', 'Bíceps', 'Barra', 3, 30, 12, 60),
    },
  ];

  const legBlocks: SuperserieBlock[] = [
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('sentadilla-con-barra', 'Sentadilla con barra', 'Piernas', 'Barra', 4, 100, 8, 120),
    },
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('peso-muerto-rumano', 'Peso muerto rumano', 'Piernas', 'Barra', 4, 85, 10, 90),
    },
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('elevacion-de-cadera-con-barra', 'Elevación de cadera con barra', 'Glúteos', 'Barra', 3, 110, 10, 90),
    },
  ];

  const coreBlocks: SuperserieBlock[] = [
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('press-militar-con-barra', 'Press militar con barra', 'Hombros', 'Barra', 4, 50, 8, 90),
    },
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('elevacion-lateral-con-mancuernas', 'Elevaciones laterales con mancuernas', 'Hombros', 'Mancuernas', 4, 12, 14, 60),
    },
    {
      id: createUid('blk'),
      isSuperserie: false,
      exerciseA: buildSeedExercise('crunch-abdominal-con-cable-de-rodillas', 'Crunch abdominal con cable de rodillas', 'Abdominales', 'Polea', 4, 35, 15, 60),
    },
  ];

  return [
    {
      id: 'routine_push_01',
      title: 'Push • Empuje Torso',
      description: 'Pectoral superior y medio, deltoides anterior y extensión de tríceps.',
      focusCategory: 'push',
      category: 'PECHO Y TRÍCEPS',
      gymName: 'Estudio Principal',
      createdAt: now,
      updatedAt: now,
      blocks: pushBlocks,
    },
    {
      id: 'routine_pull_02',
      title: 'Pull • Tracción Dorsal',
      description: 'Amplitud dorsal, densidad de espalda media y flexión de bíceps.',
      focusCategory: 'pull',
      category: 'ESPALDA Y BÍCEPS',
      gymName: 'Estudio Principal',
      createdAt: now,
      updatedAt: now,
      blocks: pullBlocks,
    },
    {
      id: 'routine_legs_03',
      title: 'Legs • Fuerza Inferior',
      description: 'Cuádriceps, cadena posterior y potencia de glúteos.',
      focusCategory: 'legs',
      category: 'PIERNAS Y GLÚTEOS',
      gymName: 'Estudio Principal',
      createdAt: now,
      updatedAt: now,
      blocks: legBlocks,
    },
    {
      id: 'routine_core_04',
      title: 'Deltoides & Core',
      description: 'Escultura de hombros en 3D y estabilidad de pared abdominal.',
      focusCategory: 'core',
      category: 'HOMBROS Y ABDOMINALES',
      gymName: 'Estudio Principal',
      createdAt: now,
      updatedAt: now,
      blocks: coreBlocks,
    },
  ];
}

export function createDefaultProfile(user: AuthUser): UserProfile {
  return {
    username: user.username,
    displayName: user.displayName,
    email: user.email || '',
    avatarUrl: user.avatarUrl || null,
    coverUrl: null,
    authProvider: user.authProvider || 'local',
    gymName: 'Estudio Principal',
    weightKg: 76,
    heightCm: 178,
    weeklyGoal: null,
    measurements: {
      neck: 38,
      shoulders: 120,
      chest: 104,
      arm_left: 38,
      forearm_left: 30,
      waist: 81,
      hips: 97,
      thigh_left: 59,
      calf_left: 39,
      back: 114,
    },
  };
}

// ============================================================================
// CAPA DE ABSTRACCIÓN VERSIONADA CON AISLAMIENTO POR USUARIO
// ============================================================================

function userKey(userId: string, scope: string): string {
  return `${PREFIX}::user::${userId}::${scope}`;
}

function readEnvelope<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw) as PersistedEnvelope<T> | T;
    if (
      parsed &&
      typeof parsed === 'object' &&
      'schemaVersion' in parsed &&
      'data' in parsed
    ) {
      return (parsed as PersistedEnvelope<T>).data;
    }
    return parsed as T;
  } catch {
    return fallback();
  }
}

function writeEnvelope<T>(key: string, data: T): void {
  const envelope: PersistedEnvelope<T> = {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: Date.now(),
    data,
  };
  try {
    localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Evitar bloqueo si localStorage alcanza cuota
  }
}

export const storageLayer = {
  // Autenticación
  getUsers(): Array<AuthUser & { passwordHash: string }> {
    return readEnvelope(AUTH_USERS_KEY, () => []);
  },
  saveUsers(users: Array<AuthUser & { passwordHash: string }>): void {
    writeEnvelope(AUTH_USERS_KEY, users);
  },
  getCurrentUser(): AuthUser | null {
    return readEnvelope<AuthUser | null>(AUTH_SESSION_KEY, () => null);
  },
  setCurrentUser(user: AuthUser | null): void {
    writeEnvelope(AUTH_SESSION_KEY, user);
  },

  // Rutinas por usuario (con hidratación de imágenes y recálculo automático del enfoque muscular)
  getRoutines(userId: string): Routine[] {
    const key = userKey(userId, 'routines');
    const existing = readEnvelope<Routine[] | null>(key, () => null);
    if (existing && Array.isArray(existing) && existing.length > 0) {
      let needsMigration = false;
      const migrated = existing.map((r) => {
        let routineChanged = false;

        const hydratedBlocks = (r.blocks || []).map((blk) => {
          const resA = hydrateRoutineExerciseMedia(blk.exerciseA);
          const resB = blk.exerciseB ? hydrateRoutineExerciseMedia(blk.exerciseB) : null;
          if (resA.changed || resB?.changed) {
            routineChanged = true;
            return {
              ...blk,
              exerciseA: resA.exercise,
              exerciseB: resB ? resB.exercise : blk.exerciseB,
            };
          }
          return blk;
        });

        const analysis = analyzeRoutineFocus(flattenRoutineBlocks(hydratedBlocks));
        if (r.focusCategory !== analysis.focusCategory || r.category !== analysis.label) {
          routineChanged = true;
        }

        if (routineChanged) {
          needsMigration = true;
          return {
            ...r,
            focusCategory: analysis.focusCategory,
            category: analysis.label,
            blocks: hydratedBlocks,
          };
        }
        return r;
      });
      if (needsMigration) writeEnvelope(key, migrated);
      return migrated;
    }
    const seeded = createSeedRoutines();
    writeEnvelope(key, seeded);
    return seeded;
  },
  saveRoutines(userId: string, routines: Routine[]): void {
    writeEnvelope(userKey(userId, 'routines'), routines);
  },

  // Historial de entrenamientos completados por usuario
  getWorkoutLogs(userId: string): WorkoutLog[] {
    return readEnvelope<WorkoutLog[]>(userKey(userId, 'logs'), () => []);
  },
  saveWorkoutLogs(userId: string, logs: WorkoutLog[]): void {
    writeEnvelope(userKey(userId, 'logs'), logs);
  },

  // Perfil y medidas por usuario
  getProfile(user: AuthUser): UserProfile {
    const key = userKey(user.id, 'profile');
    const defaults = createDefaultProfile(user);
    const loaded = readEnvelope<UserProfile>(key, () => defaults);
    return {
      ...defaults,
      ...loaded,
      measurements: {
        ...defaults.measurements,
        ...(loaded.measurements || {}),
      },
    };
  },
  saveProfile(userId: string, profile: UserProfile): void {
    writeEnvelope(userKey(userId, 'profile'), profile);
  },

  // Historial por ejercicio para detección automática de Récord Personal (PR)
  getExerciseHistory(userId: string, exerciseId: string, exerciseName: string): ExerciseHistoryEntry[] {
    const logs = this.getWorkoutLogs(userId);
    const entries: ExerciseHistoryEntry[] = [];
    const normalizedName = exerciseName.trim().toLowerCase();

    for (const log of logs) {
      const matchedSets: Array<{ weight: number; reps: number; rpe: number; isPR?: boolean }> = [];
      for (const blk of log.blocksSnapshot || []) {
        const list = [blk.exerciseA, blk.exerciseB].filter(Boolean) as RoutineExercise[];
        for (const ex of list) {
          if (
            ex.exerciseId === exerciseId ||
            ex.name.trim().toLowerCase() === normalizedName
          ) {
            for (const s of ex.sets) {
              if (s.completed && s.weight !== null && s.reps !== null) {
                matchedSets.push({
                  weight: s.weight,
                  reps: s.reps,
                  rpe: s.rpe ?? 8,
                  isPR: s.isPR,
                });
              }
            }
          }
        }
      }

      if (matchedSets.length > 0) {
        const maxWeight = Math.max(...matchedSets.map((s) => s.weight));
        const maxVolumeSet = Math.max(...matchedSets.map((s) => s.weight * s.reps));
        entries.push({
          date: log.date,
          routineTitle: log.routineTitle,
          sets: matchedSets,
          maxWeight,
          maxVolumeSet,
        });
      }
    }

    return entries;
  },
};
