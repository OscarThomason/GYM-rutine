import React, { useState, useEffect, useMemo } from 'react';
import { findCatalogExercise } from '../../core/storage/storage';

interface ExerciseMediaProps {
  exerciseId?: string;
  name: string;
  muscleGroup?: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  preferVideo?: boolean;
  className?: string;
}

// Componente resiliente para ejercicios individuales:
// Resuelve siempre la imagen/animación real de exercises.json y NUNCA muestra los renders anatómicos de categoría.
export const ExerciseMedia: React.FC<ExerciseMediaProps> = React.memo(
  ({
    exerciseId,
    name,
    muscleGroup = '',
    imageUrl,
    videoUrl,
    preferVideo = false,
    className = '',
  }) => {
    const [mediaFailed, setMediaFailed] = useState(false);

    // Si imageUrl o videoUrl faltan, buscar automáticamente el ejercicio en exercises.json
    const resolvedCatalog = useMemo(() => {
      if (imageUrl && (!preferVideo || videoUrl)) return null;
      return (
        (exerciseId ? findCatalogExercise(exerciseId, muscleGroup) : undefined) ||
        findCatalogExercise(name, muscleGroup) ||
        null
      );
    }, [exerciseId, name, muscleGroup, imageUrl, videoUrl, preferVideo]);

    const finalImageUrl = imageUrl || resolvedCatalog?.hdImage || resolvedCatalog?.image || null;
    const finalVideoUrl = videoUrl || resolvedCatalog?.videoUrl || resolvedCatalog?.mediaUrl || null;

    useEffect(() => {
      setMediaFailed(false);
    }, [finalImageUrl, finalVideoUrl]);

    const isVideoValid =
      !mediaFailed && preferVideo && finalVideoUrl && /\.(mp4|webm)(\?.*)?$/i.test(finalVideoUrl);

    if (isVideoValid && finalVideoUrl) {
      return (
        <video
          key={finalVideoUrl}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster={finalImageUrl || undefined}
          onError={() => setMediaFailed(true)}
          className={className}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            background: '#070707',
            display: 'block',
          }}
        >
          <source
            src={finalVideoUrl}
            type={finalVideoUrl.toLowerCase().includes('.webm') ? 'video/webm' : 'video/mp4'}
            onError={() => setMediaFailed(true)}
          />
        </video>
      );
    }

    if (!mediaFailed && finalImageUrl) {
      return (
        <img
          src={finalImageUrl}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={() => setMediaFailed(true)}
          className={className}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      );
    }

    // Respaldo arquitectónico minimalista si el recurso externo no carga (sin renders anatómicos de categoría)
    return (
      <div
        className={className}
        style={{
          width: '100%',
          height: '100%',
          background: '#080808',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'rgba(255, 255, 255, 0.2)',
        }}
        aria-label={name}
      >
        <svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 11V21M24 11V21M8 16H24" />
          <rect x="4" y="13" width="4" height="6" />
          <rect x="24" y="13" width="4" height="6" />
        </svg>
      </div>
    );
  }
);

ExerciseMedia.displayName = 'ExerciseMedia';
