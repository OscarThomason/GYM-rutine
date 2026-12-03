import React, { useMemo } from 'react';
import { findCatalogExercise } from '../../core/storage/storage';
import { getAnatomicalExerciseVisual } from '../../core/utils/exercisePresentation';
import { FullBodyAnatomyMap } from '../biomechanics/FullBodyAnatomyMap';

export interface AnatomicalExerciseRenderProps {
  exerciseId?: string;
  name: string;
  muscleGroup?: string;
  muscles?: string[];
  equipment?: string;
  viewMode?: 'anatomy' | 'sculptural';
  showTechBadge?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Render anatómico escultórico 3D unificado (cero fotografías de personas reales).
 * Combina nuestros renders monocromáticos locales en public/muscles/ con la capa SVG
 * de precisión muscular iluminando primarios en blanco titanio (#FFFFFF) y secundarios en gris luminoso.
 */
export const AnatomicalExerciseRender: React.FC<AnatomicalExerciseRenderProps> = React.memo(
  ({
    exerciseId,
    name,
    muscleGroup = '',
    muscles,
    equipment,
    viewMode = 'anatomy',
    showTechBadge = false,
    compact = false,
    className = '',
  }) => {
    const resolvedCatalog = useMemo(() => {
      if (muscleGroup && equipment && muscles && muscles.length > 0) return null;
      return (
        (exerciseId ? findCatalogExercise(exerciseId, muscleGroup) : undefined) ||
        findCatalogExercise(name, muscleGroup) ||
        null
      );
    }, [exerciseId, name, muscleGroup, equipment, muscles]);

    const visual = useMemo(
      () =>
        getAnatomicalExerciseVisual({
          id: resolvedCatalog?.id || exerciseId || name,
          name: resolvedCatalog?.name || name,
          muscleGroup: muscleGroup || resolvedCatalog?.muscleGroup || 'Pecho',
          muscles: muscles && muscles.length > 0 ? muscles : resolvedCatalog?.muscles,
          primaryMuscles: resolvedCatalog?.primaryMuscles,
          equipment: equipment || resolvedCatalog?.equipment || 'Fuerza',
        }),
      [resolvedCatalog, exerciseId, name, muscleGroup, muscles, equipment]
    );

    return (
      <div
        className={`anatomical-render-stage ${compact ? 'compact' : ''} ${className}`.trim()}
        aria-label={`${name} — ${visual.techBadge}`}
      >
        <div className="anatomical-render-glow" />

        {viewMode === 'sculptural' ? (
          <img
            src={visual.sculpturalImage}
            alt={name}
            loading="lazy"
            decoding="async"
            className="anatomical-sculptural-img"
          />
        ) : (
          <div className="anatomical-fullbody-wrap">
            <FullBodyAnatomyMap
              mode="heatmap"
              musclesWorked={visual.musclesMap}
              brighter={true}
              compact={compact}
            />
          </div>
        )}

        {showTechBadge && (
          <span className="anatomical-tech-badge">{visual.techBadge}</span>
        )}
      </div>
    );
  }
);

AnatomicalExerciseRender.displayName = 'AnatomicalExerciseRender';
