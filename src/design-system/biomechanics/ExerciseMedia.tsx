import React from 'react';
import { AnatomicalExerciseRender } from '../primitives/AnatomicalExerciseRender';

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
 * Utiliza exclusivamente nuestro modelo anatómico 3D monocromático (cero fotografías de personas).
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
      <AnatomicalExerciseRender
        exerciseId={exerciseId}
        name={name}
        muscleGroup={muscleGroup}
        muscles={muscles}
        equipment={equipment}
        viewMode="anatomy"
        compact={compact}
        className={className}
      />
    );
  }
);

ExerciseMedia.displayName = 'ExerciseMedia';
