import type { RoutineExercise, SuperserieBlock } from './index';

export type FocusCategoryId = 'push' | 'pull' | 'legs' | 'core';
export type RoutineFocusType = FocusCategoryId | 'hybrid';

export interface FocusCategoryDefinition {
  id: FocusCategoryId;
  label: string;
  shortLabel: string;
  subtitle: string;
  image: string;
  objectPosition: string;
}

export interface RoutineFocusAnalysis {
  mode: 'empty' | 'specific' | 'hybrid';
  focusCategory: RoutineFocusType;
  label: string;
  musclesOrdered: string[];
  musclesMap: Record<string, number>;
  specificImage: string | null;
}

export const FOCUS_CATEGORIES: readonly FocusCategoryDefinition[] = [
  {
    id: 'push',
    label: 'PECHO Y TRÍCEPS',
    shortLabel: 'Pecho y Tríceps',
    subtitle: 'Enfoque Empuje',
    image: './muscles/push.jpg',
    objectPosition: 'center 22%',
  },
  {
    id: 'pull',
    label: 'ESPALDA Y BÍCEPS',
    shortLabel: 'Espalda y Bíceps',
    subtitle: 'Enfoque Tracción',
    image: './muscles/pull.jpg',
    objectPosition: 'center 22%',
  },
  {
    id: 'legs',
    label: 'PIERNAS Y GLÚTEOS',
    shortLabel: 'Piernas y Glúteos',
    subtitle: 'Enfoque Tren Inferior',
    image: './muscles/legs.jpg',
    objectPosition: 'center 32%',
  },
  {
    id: 'core',
    label: 'HOMBROS Y ABDOMINALES',
    shortLabel: 'Hombros y Abdominales',
    subtitle: 'Enfoque Deltoides & Core',
    image: './muscles/core.jpg',
    objectPosition: 'center 24%',
  },
] as const;

export function getFocusCategoryById(id?: string | null): FocusCategoryDefinition | undefined {
  if (!id) return undefined;
  return FOCUS_CATEGORIES.find((c) => c.id === id);
}

export function resolveFocusCategory(
  focusOrCategory?: string | null,
  fallbackMuscle?: string | null
): FocusCategoryDefinition {
  const byId = getFocusCategoryById(focusOrCategory);
  if (byId) return byId;

  const text = `${focusOrCategory || ''} ${fallbackMuscle || ''}`.toLowerCase();

  if (/pierna|glúteo|gluteo|legs|cuádriceps|cuadriceps|femoral|inferior/.test(text)) {
    return FOCUS_CATEGORIES[2]; // legs
  }
  if (/espalda|bíceps|biceps|tracción|traccion|pull|dorsal|antebrazo/.test(text)) {
    return FOCUS_CATEGORIES[1]; // pull
  }
  if (/hombro|abdom|core|deltoid/.test(text)) {
    return FOCUS_CATEGORIES[3]; // core
  }
  return FOCUS_CATEGORIES[0]; // push
}

export function flattenRoutineBlocks(blocks: SuperserieBlock[] = []): RoutineExercise[] {
  const list: RoutineExercise[] = [];
  for (const blk of blocks) {
    if (blk.exerciseA) list.push(blk.exerciseA);
    if (blk.isSuperserie && blk.exerciseB) list.push(blk.exerciseB);
  }
  return list;
}

function normalizeMuscleLabel(raw: string): string {
  const k = (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (/pecho|chest|pectoral/.test(k)) return 'Pecho';
  if (/espalda|back|dorsal|lat|trap/.test(k)) return 'Espalda';
  if (/hombro|shoulder|deltoid/.test(k)) return 'Hombros';
  if (/bicep/.test(k)) return 'Bíceps';
  if (/tricep/.test(k)) return 'Tríceps';
  if (/antebrazo|forearm/.test(k)) return 'Antebrazos';
  if (/abdom|abs|core|oblic/.test(k)) return 'Abdominales';
  if (/glute/.test(k)) return 'Glúteos';
  if (/cuadricep|quad/.test(k)) return 'Cuádriceps';
  if (/femoral|isquio|hamstring/.test(k)) return 'Femorales';
  if (/pierna|legs/.test(k)) return 'Piernas';
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : 'General';
}

function muscleToBlockBucket(muscle: string): FocusCategoryId | null {
  switch (muscle) {
    case 'Pecho':
    case 'Tríceps':
      return 'push';
    case 'Espalda':
    case 'Bíceps':
    case 'Antebrazos':
      return 'pull';
    case 'Piernas':
    case 'Cuádriceps':
    case 'Femorales':
    case 'Glúteos':
      return 'legs';
    case 'Hombros':
    case 'Abdominales':
      return 'core';
    default:
      return null;
  }
}

function formatTwoMuscles(a: string, b: string): string {
  const upperA = a.toUpperCase();
  const upperB = b.toUpperCase();
  // Usar "E" si el segundo comienza por "I"
  const conj = upperB.startsWith('I') || upperB.startsWith('HI') ? 'E' : 'Y';
  return `${upperA} ${conj} ${upperB}`;
}

/**
 * Función pura que analiza los ejercicios reales de una rutina para determinar:
 * - Músculos trabajados ordenados por volumen de series
 * - Etiqueta dinámica del enfoque muscular
 * - Si corresponde uno de los 4 renders escultóricos específicos (>= 75%) o el mapa corporal completo híbrido con iluminación SVG
 */
export function analyzeRoutineFocus(
  exercises: Array<Pick<RoutineExercise, 'name' | 'muscleGroup' | 'primaryMuscles' | 'sets'>>
): RoutineFocusAnalysis {
  if (!exercises || exercises.length === 0) {
    return {
      mode: 'empty',
      focusCategory: 'hybrid',
      label: 'SIN EJERCICIOS ASIGNADOS',
      musclesOrdered: [],
      musclesMap: {},
      specificImage: null,
    };
  }

  const labelScore: Record<string, number> = {};
  const svgHeat: Record<string, number> = {};
  const bucketExerciseCount: Record<FocusCategoryId, number> = {
    push: 0,
    pull: 0,
    legs: 0,
    core: 0,
  };

  let hasUpper = false;
  let hasLower = false;

  for (const ex of exercises) {
    const weight = Math.max(1, ex.sets?.length || 3);
    const primaryList = ex.primaryMuscles?.length ? ex.primaryMuscles : [ex.muscleGroup || 'General'];
    const nameLower = (ex.name || '').toLowerCase();

    // Determinar bucket principal del ejercicio
    const leadMuscle = normalizeMuscleLabel(primaryList[0] || ex.muscleGroup || 'General');
    const leadBucket = muscleToBlockBucket(leadMuscle);
    if (leadBucket) {
      bucketExerciseCount[leadBucket] += 1;
    }

    for (const rawM of primaryList) {
      const m = normalizeMuscleLabel(rawM);
      if (m === 'General') continue;

      labelScore[m] = (labelScore[m] || 0) + weight;

      if (['Piernas', 'Cuádriceps', 'Femorales', 'Glúteos'].includes(m)) {
        hasLower = true;
      } else {
        hasUpper = true;
      }

      // Desglose anatómico preciso para FullBodyAnatomyMap
      if (m === 'Piernas') {
        if (/femoral|rumano|isquio|peso muerto/.test(nameLower)) {
          svgHeat['Femorales'] = Math.min(1, (svgHeat['Femorales'] || 0) + 0.9);
          svgHeat['Glúteos'] = Math.min(1, (svgHeat['Glúteos'] || 0) + 0.6);
        } else if (/sentadilla|prensa|cuádriceps|cuadriceps|extensión|extension|zancada/.test(nameLower)) {
          svgHeat['Cuádriceps'] = Math.min(1, (svgHeat['Cuádriceps'] || 0) + 0.9);
          if (/sentadilla|zancada/.test(nameLower)) {
            svgHeat['Glúteos'] = Math.min(1, (svgHeat['Glúteos'] || 0) + 0.55);
          }
        } else {
          svgHeat['Cuádriceps'] = Math.min(1, (svgHeat['Cuádriceps'] || 0) + 0.8);
          svgHeat['Femorales'] = Math.min(1, (svgHeat['Femorales'] || 0) + 0.8);
        }
      } else {
        svgHeat[m] = Math.min(1, (svgHeat[m] || 0) + 0.9);
      }
    }
  }

  const musclesOrdered = Object.entries(labelScore)
    .sort((a, b) => b[1] - a[1])
    .map(([m]) => m);

  // Evaluar si >= 75% de los ejercicios pertenece a uno de los 4 bloques específicos
  const totalEx = exercises.length;
  const sortedBuckets = (Object.entries(bucketExerciseCount) as Array<[FocusCategoryId, number]>).sort(
    (a, b) => b[1] - a[1]
  );
  const [topBucket, topBucketCount] = sortedBuckets[0];
  const topRatio = totalEx > 0 ? topBucketCount / totalEx : 0;

  if (topRatio >= 0.75) {
    const def = getFocusCategoryById(topBucket)!;
    // Determinar etiqueta limpia: si coincide con el bloque clásico, usar su etiqueta oficial;
    // si es un único músculo concreto dentro de un bloque (ej. solo Pecho), o 2 del bloque, reflejarlo con claridad
    let label = def.label;
    if (musclesOrdered.length === 1) {
      label = musclesOrdered[0].toUpperCase();
    } else if (musclesOrdered.length === 2) {
      const pairBuckets = musclesOrdered.map(muscleToBlockBucket);
      if (pairBuckets.every((b) => b === topBucket)) {
        label = def.label;
      } else {
        label = formatTwoMuscles(musclesOrdered[0], musclesOrdered[1]);
      }
    }

    return {
      mode: 'specific',
      focusCategory: def.id,
      label,
      musclesOrdered,
      musclesMap: svgHeat,
      specificImage: def.image,
    };
  }

  // Caso B — Rutina Mixta, Híbrida o Full Body
  let hybridLabel = 'RUTINA HÍBRIDA';
  if (musclesOrdered.length === 1) {
    hybridLabel = musclesOrdered[0].toUpperCase();
  } else if (musclesOrdered.length === 2) {
    hybridLabel = formatTwoMuscles(musclesOrdered[0], musclesOrdered[1]);
  } else if (musclesOrdered.length >= 3) {
    if (hasUpper && hasLower) {
      hybridLabel = 'FULL BODY • HÍBRIDO';
    } else {
      hybridLabel = musclesOrdered
        .slice(0, 3)
        .map((m) => m.toUpperCase())
        .join(' · ');
    }
  }

  return {
    mode: 'hybrid',
    focusCategory: 'hybrid',
    label: hybridLabel,
    musclesOrdered,
    musclesMap: svgHeat,
    specificImage: null,
  };
}
