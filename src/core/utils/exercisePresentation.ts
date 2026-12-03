import type { CatalogExercise, FocusCategoryId } from '../types';
import { resolveAssetUrl } from './assets';

export type AnatomicalPattern = FocusCategoryId | 'arms';

export interface SummarizedStep {
  index: string;
  phase: string;
  text: string;
}

export interface AnatomicalExerciseVisualInfo {
  pattern: AnatomicalPattern;
  sculpturalImage: string;
  fullBodyMapImage: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  musclesMap: Record<string, number>;
  techBadge: string;
  frames: string[];
  sculpturalFallbackImage: string;
}

function norm(value = ''): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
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

  for (const p of primarySet) {
    secondarySet.delete(p);
  }

  return {
    primary: Array.from(primarySet),
    secondary: Array.from(secondarySet),
  };
}

function resolveAnatomicalPattern(primaryGroup: string): AnatomicalPattern {
  const g = norm(primaryGroup);
  if (/bicep|tricep|antebrazo/.test(g)) return 'arms';
  if (/pecho/.test(g)) return 'push';
  if (/espalda/.test(g)) return 'pull';
  if (/pierna|glute|cuadricep|femoral/.test(g)) return 'legs';
  return 'core';
}

function resolveSculpturalRenderPath(primaryGroup: string): string {
  const g = norm(primaryGroup);
  if (/pecho|tricep/.test(g)) return 'muscles/push.jpg';
  if (/espalda|bicep|antebrazo/.test(g)) return 'muscles/pull.jpg';
  if (/pierna|glute|cuadricep|femoral/.test(g)) return 'muscles/legs.jpg';
  return 'muscles/core.jpg';
}

/**
 * Resolver anatómico unificado 100% libre de fotografías de personas reales.
 * Combina los renders escultóricos 3D en public/muscles/ con la capa SVG
 * de iluminación de fibras primarias (#FFFFFF) y secundarias (gris luminoso).
 */
export function getAnatomicalExerciseVisual(
  exercise: Partial<
    Pick<
      CatalogExercise,
      'id' | 'name' | 'muscleGroup' | 'muscles' | 'primaryMuscles' | 'equipment'
    >
  >
): AnatomicalExerciseVisualInfo {
  const muscleGroup = exercise.muscleGroup || 'Pecho';
  const name = exercise.name || '';
  const pattern = resolveAnatomicalPattern(muscleGroup);
  const sculpturalImage = resolveAssetUrl(resolveSculpturalRenderPath(muscleGroup));
  const fullBodyMapImage = resolveAssetUrl('muscles/full-body-map.png');

  const { primary, secondary } = detectSecondaryMuscles(
    muscleGroup,
    name,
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

  const equipLabel = (exercise.equipment || 'Fuerza').toUpperCase();
  const primaryLabel = (primary[0] || muscleGroup).toUpperCase();
  const techBadge = `${equipLabel} • ${primaryLabel}`;

  return {
    pattern,
    sculpturalImage,
    fullBodyMapImage,
    primaryMuscles: primary,
    secondaryMuscles: secondary,
    musclesMap,
    techBadge,
    frames: [fullBodyMapImage, sculpturalImage],
    sculpturalFallbackImage: sculpturalImage,
  };
}

export const getExerciseVisual = getAnatomicalExerciseVisual;

function truncateWords(sentence: string, maxWords: number): string {
  const cleaned = sentence
    .replace(/\s+/g, ' ')
    .replace(/^[\d.\-\s•]+/, '')
    .trim();

  if (!cleaned) return '';

  const primaryClause = cleaned.split(/[.;]/)[0]?.trim() || cleaned;
  const words = primaryClause.split(/\s+/);

  if (words.length <= maxWords) {
    return primaryClause.endsWith('.') ? primaryClause : `${primaryClause}.`;
  }

  const sliced = words.slice(0, maxWords).join(' ').replace(/[,:;\-]+$/, '');
  return `${sliced}.`;
}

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

function inferStepPhase(stepText: string, position: number, total: number, pattern: AnatomicalPattern): string {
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

export function summarizeExecutionSteps(
  steps: string[] = [],
  exercise?: Pick<CatalogExercise, 'name' | 'muscleGroup' | 'equipment'>
): SummarizedStep[] {
  const pattern = resolveAnatomicalPattern(exercise?.muscleGroup || '');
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
