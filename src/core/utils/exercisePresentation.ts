import type { CatalogExercise, FocusCategoryId } from '../types';
import { resolveAssetUrl } from './assets';

export interface SummarizedStep {
  index: string;
  phase: string;
  text: string;
}

export interface ExerciseVisualInfo {
  frames: string[];
  pattern: FocusCategoryId;
  sculpturalFallbackImage: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  musclesMap: Record<string, number>;
}

function norm(value = ''): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function isBlockedHost(url?: string | null): boolean {
  return Boolean(url && url.includes('api.smartworkout.app'));
}

function detectSecondaryMuscles(
  primaryGroup: string,
  exName: string,
  existingMuscles: string[]
): { primary: string[]; secondary: string[] } {
  const g = norm(primaryGroup);
  const n = norm(exName);

  const primarySet = new Set<string>();
  const secondarySet = new Set<string>();

  // Separación biomecánica precisa para piernas
  if (g.includes('pierna') || g.includes('cuadricep') || g.includes('femoral')) {
    if (/rumano|femoral|isquio|curl|peso muerto|buenos dias|good morning/.test(n)) {
      primarySet.add('Femorales');
      secondarySet.add('Glúteos');
      secondarySet.add('Espalda');
    } else if (/gemelo|pantorrilla|talon|calf/.test(n)) {
      primarySet.add('Femorales');
      secondarySet.add('Cuádriceps');
    } else {
      primarySet.add('Cuádriceps');
      secondarySet.add('Glúteos');
      secondarySet.add('Femorales');
    }
  } else if (g.includes('glute')) {
    primarySet.add('Glúteos');
    secondarySet.add('Femorales');
    secondarySet.add('Cuádriceps');
  } else if (g.includes('pecho') || g.includes('pectoral')) {
    primarySet.add('Pecho');
    if (/apertura|cruce|fly|pec deck|contractor/.test(n)) {
      secondarySet.add('Hombros');
    } else {
      secondarySet.add('Tríceps');
      secondarySet.add('Hombros');
    }
  } else if (g.includes('espalda') || g.includes('dorsal')) {
    primarySet.add('Espalda');
    secondarySet.add('Bíceps');
    secondarySet.add('Antebrazos');
    if (/cara|face pull|pajaro|posterior|remo/.test(n)) {
      secondarySet.add('Hombros');
    }
  } else if (g.includes('hombro') || g.includes('deltoid')) {
    primarySet.add('Hombros');
    if (/press|militar|arnold|empuje|push/.test(n)) {
      secondarySet.add('Tríceps');
      secondarySet.add('Pecho');
    } else if (/cara|face pull|pajaro|inversa|rear|posterior/.test(n)) {
      secondarySet.add('Espalda');
    } else {
      secondarySet.add('Antebrazos');
    }
  } else if (g.includes('bicep')) {
    primarySet.add('Bíceps');
    secondarySet.add('Antebrazos');
  } else if (g.includes('tricep')) {
    primarySet.add('Tríceps');
    secondarySet.add('Hombros');
    if (/fondo|dip|cerrado/.test(n)) {
      secondarySet.add('Pecho');
    }
  } else if (g.includes('antebrazo')) {
    primarySet.add('Antebrazos');
    secondarySet.add('Bíceps');
  } else if (g.includes('abdom') || g.includes('core')) {
    primarySet.add('Abdominales');
    secondarySet.add('Espalda');
  } else {
    primarySet.add(primaryGroup || 'Pecho');
  }

  for (const m of existingMuscles) {
    if (!m) continue;
    if (norm(m) === 'piernas') continue;
    if (!primarySet.has(m)) {
      secondarySet.add(m);
    }
  }

  // Asegurar que ningún primario esté duplicado en secundarios
  for (const p of primarySet) {
    secondarySet.delete(p);
  }

  return {
    primary: Array.from(primarySet),
    secondary: Array.from(secondarySet),
  };
}

function resolveMovementPattern(primaryGroup: string): FocusCategoryId {
  const g = norm(primaryGroup);
  if (/pecho|tricep/.test(g)) return 'push';
  if (/espalda|bicep|antebrazo/.test(g)) return 'pull';
  if (/pierna|glute|cuadricep|femoral/.test(g)) return 'legs';
  return 'core';
}

const PATTERN_FALLBACK_IMAGE: Record<FocusCategoryId, string> = {
  push: 'muscles/push.jpg',
  pull: 'muscles/pull.jpg',
  legs: 'muscles/legs.jpg',
  core: 'muscles/core.jpg',
};

/**
 * Resuelve las ilustraciones/fotogramas reales del ejercicio (con resolveAssetUrl)
 * y genera el respaldo anatómico escultórico y mapa primario/secundario.
 */
export function getExerciseVisual(
  exercise: Pick<
    CatalogExercise,
    'id' | 'name' | 'muscleGroup' | 'muscles' | 'primaryMuscles' | 'image' | 'hdImage' | 'stills'
  >
): ExerciseVisualInfo {
  const rawCandidates = [
    exercise.hdImage,
    exercise.image,
    ...(exercise.stills || []),
  ];

  const frames: string[] = [];
  for (const candidate of rawCandidates) {
    if (
      typeof candidate === 'string' &&
      candidate.trim().length > 0 &&
      !isBlockedHost(candidate)
    ) {
      const resolved = resolveAssetUrl(candidate);
      if (resolved && !frames.includes(resolved)) {
        frames.push(resolved);
      }
    }
  }

  const pattern = resolveMovementPattern(exercise.muscleGroup || '');
  const sculpturalFallbackImage = resolveAssetUrl(PATTERN_FALLBACK_IMAGE[pattern]);

  const { primary, secondary } = detectSecondaryMuscles(
    exercise.muscleGroup || '',
    exercise.name || '',
    exercise.muscles || exercise.primaryMuscles || []
  );

  const musclesMap: Record<string, number> = {};
  for (const p of primary) {
    musclesMap[p] = 1.0;
  }
  for (const s of secondary) {
    if (!musclesMap[s]) {
      musclesMap[s] = 0.45;
    }
  }

  return {
    frames,
    pattern,
    sculpturalFallbackImage,
    primaryMuscles: primary,
    secondaryMuscles: secondary,
    musclesMap,
  };
}

function truncateWords(sentence: string, maxWords: number): string {
  const cleaned = sentence
    .replace(/\s+/g, ' ')
    .replace(/^[\d.\-\s•]+/, '')
    .trim();

  if (!cleaned) return '';

  // Cortar primero en punto y coma o dos puntos si ya ofrece una cláusula completa
  const primaryClause = cleaned.split(/[.;]/)[0]?.trim() || cleaned;
  const words = primaryClause.split(/\s+/);

  if (words.length <= maxWords) {
    return primaryClause.endsWith('.') ? primaryClause : `${primaryClause}.`;
  }

  const sliced = words.slice(0, maxWords).join(' ').replace(/[,:;\-]+$/, '');
  return `${sliced}.`;
}

/**
 * Reduce cualquier descripción larga a una única frase biomecánica de 1 línea (máx. 14 palabras).
 */
export function summarizeBiomechanicsLine(
  exercise: Pick<CatalogExercise, 'name' | 'muscleGroup' | 'equipment' | 'description'>
): string {
  if (exercise.description && exercise.description.trim().length > 0) {
    const firstSentence = exercise.description.split(/(?<=[.!?])\s+/)[0] || exercise.description;
    const compact = truncateWords(firstSentence, 14);
    if (compact.length > 10) return compact;
  }

  const eq = exercise.equipment ? `con ${exercise.equipment.toLowerCase()}` : '';
  return `Trabajo técnico enfocado en ${exercise.muscleGroup.toLowerCase()} ${eq} con recorrido controlado.`.replace(/\s+/g, ' ');
}

function inferStepPhase(stepText: string, position: number, total: number, pattern: FocusCategoryId): string {
  const t = norm(stepText);
  if (position === 0 || /coloc|sient|acuest|ponte|sujeta|agarra|ajusta|toma|pies|banco|posicion inicial/.test(t)) {
    return 'PREPARACIÓN';
  }
  if (/baja|descien|flexion|estira|lleva.*atras|regresa|vuelve|control/.test(t)) {
    return position === total - 1 ? 'CONTROL' : 'DESCENSO';
  }
  if (/empuja|sube|eleva|extiende|tira|jala|contrae|aprieta|arriba/.test(t)) {
    return pattern === 'pull' ? 'TRACCIÓN' : 'EMPUJE';
  }
  if (position === total - 1) return 'CONTROL';
  return position === 1 ? (pattern === 'pull' ? 'TRACCIÓN' : 'DESCENSO') : 'EJECUCIÓN';
}

/**
 * Condensa cualquier lista de instrucciones (aunque tenga 8-12 pasos)
 * en 3 o 4 pasos clave, cortos y accionables (máx. 12 palabras por paso).
 */
export function summarizeExecutionSteps(
  steps: string[] = [],
  exercise?: Pick<CatalogExercise, 'name' | 'muscleGroup' | 'equipment'>
): SummarizedStep[] {
  const pattern = resolveMovementPattern(exercise?.muscleGroup || '');
  const valid = steps
    .map((s) => (s || '').replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 4);

  if (valid.length === 0) {
    return [
      {
        index: '01',
        phase: 'PREPARACIÓN',
        text: `Ajusta tu postura y sujeta el equipo con el abdomen firme.`,
      },
      {
        index: '02',
        phase: pattern === 'pull' ? 'TRACCIÓN' : 'DESCENSO',
        text: `Ejecuta el recorrido principal de forma controlada y sin impulsos.`,
      },
      {
        index: '03',
        phase: 'CONTROL',
        text: `Pausa breve en máxima contracción y regresa suavemente al inicio.`,
      },
    ];
  }

  // Seleccionar máximo 3 o 4 pasos representativos (inicio, fase 1, fase 2, control/final)
  let selected: string[];
  if (valid.length <= 4) {
    selected = valid;
  } else {
    const i0 = 0;
    const i1 = Math.max(1, Math.round((valid.length - 1) * 0.36));
    const i2 = Math.max(i1 + 1, Math.round((valid.length - 1) * 0.7));
    const i3 = valid.length - 1;
    const uniqueIdx = Array.from(new Set([i0, i1, i2, i3])).slice(0, 4);
    selected = uniqueIdx.map((idx) => valid[idx]);
  }

  return selected.map((raw, idx) => ({
    index: String(idx + 1).padStart(2, '0'),
    phase: inferStepPhase(raw, idx, selected.length, pattern),
    text: truncateWords(raw, 12),
  }));
}

export function summarizeKeyTip(tips?: string[]): string | null {
  if (!tips || tips.length === 0) return null;
  const first = tips.find((t) => t && t.trim().length > 8);
  if (!first) return null;
  return truncateWords(first, 14);
}
