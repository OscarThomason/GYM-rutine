import React, { useState, useEffect, useMemo } from 'react';
import { findCatalogExercise } from '../../core/storage/storage';
import { resolveAssetUrl } from '../../core/utils/assets';

interface ExerciseMediaProps {
  exerciseId?: string;
  name: string;
  muscleGroup?: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  preferVideo?: boolean;
  className?: string;
}

function isBlockedExternalHost(url?: string | null): boolean {
  return Boolean(url && url.includes('api.smartworkout.app'));
}

// Componente resiliente para ejercicios individuales:
// Resuelve siempre URLs normalizadas con resolveAssetUrl + referrerPolicy="no-referrer",
// reproduce animación por fotogramas (0.jpg <-> 1.jpg) en vista de detalle y solo cae a la mancuerna si todo falla.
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
    const [frameIdx, setFrameIdx] = useState(0);

    const resolvedCatalog = useMemo(() => {
      return (
        (exerciseId ? findCatalogExercise(exerciseId, muscleGroup) : undefined) ||
        findCatalogExercise(name, muscleGroup) ||
        null
      );
    }, [exerciseId, name, muscleGroup]);

    // Lista ordenada y deduplicada de candidatos de imagen (descartando URLs bloqueadas antiguas de localStorage)
    const imageCandidates = useMemo(() => {
      const safePropUrl = isBlockedExternalHost(imageUrl) ? null : imageUrl;
      const raw = [
        safePropUrl,
        resolvedCatalog?.hdImage,
        resolvedCatalog?.image,
        ...(resolvedCatalog?.stills || []),
      ];
      const unique: string[] = [];
      for (const candidate of raw) {
        if (
          typeof candidate === 'string' &&
          candidate.trim().length > 0 &&
          !isBlockedExternalHost(candidate)
        ) {
          const resolved = resolveAssetUrl(candidate);
          if (resolved && !unique.includes(resolved)) {
            unique.push(resolved);
          }
        }
      }
      return unique;
    }, [imageUrl, resolvedCatalog]);

    // Fotogramas animados (inicio <-> contracción) para la vista de detalle
    const animatedFrames = useMemo(() => {
      const stills = (resolvedCatalog?.stills || [])
        .filter((u) => Boolean(u) && !isBlockedExternalHost(u))
        .map((u) => resolveAssetUrl(u))
        .filter(Boolean);
      return stills.length >= 2 ? stills : [];
    }, [resolvedCatalog]);

    const rawVideo = isBlockedExternalHost(videoUrl)
      ? null
      : videoUrl || resolvedCatalog?.videoUrl || resolvedCatalog?.mediaUrl || null;
    const finalVideoUrl = rawVideo && !isBlockedExternalHost(rawVideo) ? resolveAssetUrl(rawVideo) : null;
    const candidatesKey = imageCandidates.join('|');

    useEffect(() => {
      setImgCandidateIdx(0);
      setVideoFailed(false);
      setFrameIdx(0);
    }, [exerciseId, name, candidatesKey, finalVideoUrl]);

    // En vista de detalle (preferVideo=true), si no hay mp4 pero sí 2 fotogramas, alternarlos como animación fluida
    useEffect(() => {
      if (!preferVideo || animatedFrames.length < 2 || finalVideoUrl) return;
      const timer = window.setInterval(() => {
        setFrameIdx((prev) => (prev + 1) % animatedFrames.length);
      }, 950);
      return () => window.clearInterval(timer);
    }, [preferVideo, animatedFrames.length, finalVideoUrl]);

    const currentImageUrl =
      preferVideo && animatedFrames.length >= 2 && imgCandidateIdx === 0
        ? animatedFrames[frameIdx % animatedFrames.length]
        : imageCandidates[imgCandidateIdx] || null;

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
          key={preferVideo && animatedFrames.length >= 2 ? animatedFrames[0] : currentImageUrl}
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
