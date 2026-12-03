import React, { useState, useEffect, useMemo } from 'react';
import { findCatalogExercise } from '../../core/storage/storage';
import { resolveAssetUrl } from '../../core/utils/assets';
import { getExerciseVisual } from '../../core/utils/exercisePresentation';
import { FullBodyAnatomyMap } from './FullBodyAnatomyMap';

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
// Resuelve URLs normalizadas con resolveAssetUrl + referrerPolicy="no-referrer",
// reproduce animación por fotogramas (0.jpg <-> 1.jpg) en vista de detalle
// y cae a la vista anatómica escultórica monocromática si falla toda fuente externa.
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

    const visual = useMemo(
      () =>
        getExerciseVisual({
          id: resolvedCatalog?.id || exerciseId || name,
          name: resolvedCatalog?.name || name,
          muscleGroup: resolvedCatalog?.muscleGroup || muscleGroup || 'Pecho',
          muscles: resolvedCatalog?.muscles || [],
          primaryMuscles: resolvedCatalog?.primaryMuscles,
          image:
            (isBlockedExternalHost(imageUrl) ? resolvedCatalog?.image : imageUrl || resolvedCatalog?.image) ??
            null,
          hdImage: resolvedCatalog?.hdImage,
          stills: resolvedCatalog?.stills,
        }),
      [resolvedCatalog, exerciseId, name, muscleGroup, imageUrl]
    );

    const imageCandidates = visual.frames;
    const animatedFrames = imageCandidates.length >= 2 ? imageCandidates : [];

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

    // Respaldo escultórico anatómico 3D iluminando el grupo muscular exacto del ejercicio (100% GitHub-safe)
    return (
      <div
        className={className}
        style={{
          width: '100%',
          height: '100%',
          background: '#050505',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 6,
        }}
        aria-label={name}
      >
        <FullBodyAnatomyMap
          mode="heatmap"
          musclesWorked={visual.musclesMap}
          brighter={true}
          compact={true}
        />
      </div>
    );
  }
);

ExerciseMedia.displayName = 'ExerciseMedia';
