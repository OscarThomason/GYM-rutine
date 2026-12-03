import React from 'react';
import { ExerciseAnimationPlayer } from '../primitives/ExerciseAnimationPlayer';

interface ExerciseMediaProps {
  exerciseId?: string;
  name: string;
  muscleGroup?: string;
  muscles?: string[];
  equipment?: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  preferVideo?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Wrapper unificado de medios de ejercicio:
 * Utiliza el visor biomecánico animado Dual-Frame / SVG articulado (cero fotos de personas).
 */
export const ExerciseMedia: React.FC<ExerciseMediaProps> = React.memo(
  ({
    exerciseId,
    name,
    muscleGroup = '',
    muscles,
    equipment,
    compact = false,
    className = '',
  }) => {
    return (
      <ExerciseAnimationPlayer
        exerciseId={exerciseId}
        name={name}
        muscleGroup={muscleGroup}
        muscles={muscles}
        equipment={equipment}
        compact={compact}
        className={className}
      />
    );
  }
);

ExerciseMedia.displayName = 'ExerciseMedia';
