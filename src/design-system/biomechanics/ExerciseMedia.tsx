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
// Resuelve la cadena completa de URLs reales de exercises.json con referrerPolicy="no-referrer"
// y solo muestra el respaldo de mancuerna si todas las URLs fallan realmente.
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
    const [videoFailed, setVideoFailed] = useState(false);
    const [imgCandidateIdx, setImgCandidateIdx] = useState(0);

    // Buscar el registro del catálogo para tener stills/hdImage/videoUrl de respaldo
    const resolvedCatalog = useMemo(() => {
      return (
        (exerciseId ? findCatalogExercise(exerciseId, muscleGroup) : undefined) ||
        findCatalogExercise(name, muscleGroup) ||
        null
      );
    }, [exerciseId, name, muscleGroup]);

    // Lista deduplicada de candidatos de imagen (imageUrl -> hdImage -> image -> stills[])
    const imageCandidates = useMemo(() => {
      const raw = [
        imageUrl,
        resolvedCatalog?.hdImage,
        resolvedCatalog?.image,
        ...(resolvedCatalog?.stills || []),
      ];
      const unique: string[] = [];
      for (const candidate of raw) {
        if (typeof candidate === 'string' && candidate.trim().length > 0 && !unique.includes(candidate)) {
          unique.push(candidate);
        }
      }
      return unique;
    }, [imageUrl, resolvedCatalog]);

    const finalVideoUrl = videoUrl || resolvedCatalog?.videoUrl || resolvedCatalog?.mediaUrl || null;
    const candidatesKey = imageCandidates.join('|');

    // Reiniciar estado de error cada vez que cambia el ejercicio, filtro o fuente de imagen/video
    useEffect(() => {
      setImgCandidateIdx(0);
      setVideoFailed(false);
    }, [exerciseId, name, candidatesKey, finalVideoUrl]);

    const currentImageUrl = imageCandidates[imgCandidateIdx] || null;
    const isVideoValid =
      !videoFailed && preferVideo && finalVideoUrl && /\.(mp4|webm)(\?.*)?$/i.test(finalVideoUrl);

    if (isVideoValid && finalVideoUrl) {
      return (
        <video
          key={finalVideoUrl}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          poster={currentImageUrl || undefined}
          onError={() => setVideoFailed(true)}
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
            onError={() => setVideoFailed(true)}
          />
        </video>
      );
    }

    if (currentImageUrl) {
      return (
        <img
          key={currentImageUrl}
          src={currentImageUrl}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgCandidateIdx((idx) => idx + 1)}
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

    // Respaldo arquitectónico minimalista únicamente si todas las URLs externas fallan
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
