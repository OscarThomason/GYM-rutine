// Servicio de Persistencia para GYM-RUTINE
import { DEFAULT_ROUTINES } from '../data/defaultRoutines.js';
import { BODY_MEASUREMENT_POINTS } from '../data/muscleMap.js';

const STORAGE_KEYS = {
  ROUTINES: 'gym_rutine_saved_routines',
  ACTIVE_WORKOUT: 'gym_rutine_active_workout',
  WORKOUT_POSTS: 'gym_rutine_workout_posts',
  WORKOUT_HISTORY: 'gym_rutine_history',
  BODY_MEASUREMENTS: 'gym_rutine_body_measurements',
  SETTINGS: 'gym_rutine_settings'
};

// Inicialización de datos
export function initStorage() {
  const existingRoutines = localStorage.getItem(STORAGE_KEYS.ROUTINES);
  if (!existingRoutines) {
    localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(DEFAULT_ROUTINES));
  } else {
    try {
      const parsed = JSON.parse(existingRoutines);
      // Si tiene menos rutinas o faltan campos de portada, fusionar con las nuevas predeterminadas
      if (parsed.length < DEFAULT_ROUTINES.length || !parsed[0].coverImage) {
        const merged = [...DEFAULT_ROUTINES];
        parsed.forEach(r => {
          if (!merged.some(m => m.id === r.id)) {
            merged.push(r);
          }
        });
        localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(merged));
      }
    } catch (e) {
      localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(DEFAULT_ROUTINES));
    }
  }

  if (!localStorage.getItem(STORAGE_KEYS.BODY_MEASUREMENTS)) {
    const initialMeasurements = {};
    BODY_MEASUREMENT_POINTS.forEach(pt => {
      initialMeasurements[pt.id] = pt.defaultVal;
    });
    const initialRecord = {
      date: new Date().toISOString(),
      measurements: initialMeasurements,
      notes: "Registro inicial de medidas corporales."
    };
    localStorage.setItem(STORAGE_KEYS.BODY_MEASUREMENTS, JSON.stringify([initialRecord]));
  }

  if (!localStorage.getItem(STORAGE_KEYS.WORKOUT_POSTS)) {
    // Generar una publicación de ejemplo realista
    const samplePost = {
      id: "post_sample_1",
      routineId: "routine_push_day",
      routineTitle: "Push Day • Torso Empuje",
      gymName: "Iron Temple Gym",
      date: new Date(Date.now() - 86400000 * 2).toISOString(), // Hace 2 días
      durationSeconds: 3120, // 52 minutos
      formattedDuration: "52m 00s",
      totalVolumeKg: 4280,
      totalVolumeLb: Math.round(4280 * 2.20462),
      completedSetsCount: 16,
      totalSetsCount: 17,
      heatmap: {
        chest: 0.95,
        shoulders: 0.8,
        triceps: 0.85
      },
      exercisesSummary: [
        { name: "Barbell Bench Press", setsCompleted: 4, bestWeight: "80 kg x 6 reps", notes: "Excelente fuerza hoy." },
        { name: "Incline Dumbbell Press", setsCompleted: 3, bestWeight: "28 kg x 8 reps", notes: "" },
        { name: "Overhead Press", setsCompleted: 3, bestWeight: "50 kg x 8 reps", notes: "" },
        { name: "Cable Triceps Pushdown", setsCompleted: 3, bestWeight: "32.5 kg x 10 reps", notes: "" },
        { name: "Dumbbell Lateral Raise", setsCompleted: 3, bestWeight: "14 kg x 12 reps", notes: "" }
      ]
    };
    localStorage.setItem(STORAGE_KEYS.WORKOUT_POSTS, JSON.stringify([samplePost]));
  }
}

// Rutinas
export function getRoutines() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ROUTINES);
    return raw ? JSON.parse(raw) : DEFAULT_ROUTINES;
  } catch (e) {
    console.error("Error al leer rutinas:", e);
    return DEFAULT_ROUTINES;
  }
}

export function saveRoutine(routine) {
  const routines = getRoutines();
  const index = routines.findIndex(r => r.id === routine.id);
  if (index >= 0) {
    routines[index] = routine;
  } else {
    routines.unshift(routine);
  }
  localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
  return routine;
}

export function deleteRoutine(routineId) {
  const routines = getRoutines().filter(r => r.id !== routineId);
  localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
}

// Rutina Activa (en curso)
export function getActiveWorkout() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_WORKOUT);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function saveActiveWorkout(workout) {
  if (!workout) {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_WORKOUT);
  } else {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_WORKOUT, JSON.stringify(workout));
  }
}

export function clearActiveWorkout() {
  localStorage.removeItem(STORAGE_KEYS.ACTIVE_WORKOUT);
}

// Publicaciones de Perfil (Posts de rutinas terminadas)
export function getWorkoutPosts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKOUT_POSTS);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function saveWorkoutPost(post) {
  const posts = getWorkoutPosts();
  posts.unshift(post); // El más reciente primero
  localStorage.setItem(STORAGE_KEYS.WORKOUT_POSTS, JSON.stringify(posts));
  return post;
}

// Medidas Corporales
export function getMeasurementHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BODY_MEASUREMENTS);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function getLatestMeasurements() {
  const history = getMeasurementHistory();
  if (history.length > 0) {
    return history[0].measurements;
  }
  const fallback = {};
  BODY_MEASUREMENT_POINTS.forEach(pt => { fallback[pt.id] = pt.defaultVal; });
  return fallback;
}

export function saveMeasurementRecord(measurements, notes = "") {
  const history = getMeasurementHistory();
  const record = {
    date: new Date().toISOString(),
    measurements,
    notes
  };
  history.unshift(record);
  localStorage.setItem(STORAGE_KEYS.BODY_MEASUREMENTS, JSON.stringify(history));
  return record;
}

// Días de entrenamiento para el Calendario
export function getTrainedDates() {
  const posts = getWorkoutPosts();
  const datesMap = {};
  posts.forEach(post => {
    const dateKey = post.date.split('T')[0]; // YYYY-MM-DD
    if (!datesMap[dateKey]) {
      datesMap[dateKey] = [];
    }
    datesMap[dateKey].push(post);
  });
  return datesMap;
}

// Configuración general
export function getSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return raw ? JSON.parse(raw) : { soundEnabled: true, preferredUnit: "kg" };
  } catch (e) {
    return { soundEnabled: true, preferredUnit: "kg" };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}
