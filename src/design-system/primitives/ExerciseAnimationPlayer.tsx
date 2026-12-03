import React, { useState, useMemo, useId, useEffect } from 'react';
import { findCatalogExercise } from '../../core/storage/storage';
import { resolveAssetUrl } from '../../core/utils/assets';
import { getAnatomicalExerciseVisual } from '../../core/utils/exercisePresentation';
import { audioEngine } from '../../core/audio/audioEngine';

export type AnimationPhaseMode = 'auto' | 0 | 1;

export type MotionPattern =
  | 'horizontal-push'
  | 'pushup'
  | 'vertical-push'
  | 'lateral-raise'
  | 'vertical-pull'
  | 'horizontal-pull'
  | 'arm-curl'
  | 'arm-triceps'
  | 'knee-dominant'
  | 'hip-dominant'
  | 'core';

export interface ExerciseAnimationPlayerProps {
  exerciseId?: string;
  name: string;
  muscleGroup?: string;
  muscles?: string[];
  equipment?: string;
  frame1?: string | null;
  frame2?: string | null;
  phaseMode?: AnimationPhaseMode;
  onPhaseModeChange?: (mode: AnimationPhaseMode) => void;
  showControls?: boolean;
  showTechBadge?: boolean;
  compact?: boolean;
  className?: string;
}

function norm(value = ''): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Manifiesto de pares de ilustraciones dual-frame presentes en public/exercises/[slug]-1.jpg y [slug]-2.jpg
const DUAL_FRAME_SLUGS: Array<{
  slug: string;
  match: (idNorm: string, nameNorm: string, muscleNorm: string, equipNorm: string) => boolean;
}> = [
  {
    slug: 'press-inclinado-mancuernas',
    match: (idNorm, nameNorm, muscleNorm, equipNorm) =>
      idNorm === 'press-inclinado-con-mancuernas' ||
      idNorm === 'press-inclinado-mancuernas' ||
      (muscleNorm.includes('pecho') &&
        equipNorm.includes('mancuerna') &&
        /inclinado/.test(nameNorm) &&
        /press/.test(nameNorm)),
  },
  {
    slug: 'press-inclinado-barra',
    match: (idNorm, nameNorm, muscleNorm, equipNorm) =>
      idNorm === 'press-inclinado-con-barra' ||
      idNorm === 'press-inclinado-barra' ||
      (muscleNorm.includes('pecho') &&
        equipNorm.includes('barra') &&
        /inclinado/.test(nameNorm) &&
        /press/.test(nameNorm)),
  },
  {
    slug: 'press-banca-barra',
    match: (idNorm, nameNorm, muscleNorm, equipNorm) =>
      idNorm === 'press-de-banca' ||
      idNorm === 'press-banca-barra' ||
      (muscleNorm.includes('pecho') &&
        equipNorm.includes('barra') &&
        /press/.test(nameNorm) &&
        !/inclinado|declinado/.test(nameNorm)),
  },
  {
    slug: 'aperturas-contractora-pecho',
    match: (idNorm, nameNorm, muscleNorm) =>
      idNorm === 'aperturas-en-contractora-de-pecho' ||
      idNorm === 'aperturas-contractora-pecho' ||
      (muscleNorm.includes('pecho') && /contractor|pec deck|peck deck/.test(nameNorm)),
  },
  {
    slug: 'cruce-poleas-alto',
    match: (idNorm, nameNorm, muscleNorm) =>
      idNorm === 'cruce-de-poleas-alto' ||
      idNorm === 'cruce-poleas-alto' ||
      (muscleNorm.includes('pecho') && /cruce/.test(nameNorm) && /alto/.test(nameNorm)),
  },
  {
    slug: 'cruce-polea-medio',
    match: (idNorm, nameNorm, muscleNorm) =>
      idNorm === 'cruce-de-polea-medio' ||
      idNorm === 'cruce-polea-medio' ||
      (muscleNorm.includes('pecho') && /cruce/.test(nameNorm) && /medio/.test(nameNorm)),
  },
  {
    slug: 'cruce-poleas-bajas',
    match: (idNorm, nameNorm, muscleNorm) =>
      idNorm === 'cruce-de-poleas-bajo' ||
      idNorm === 'cruce-poleas-bajas' ||
      (muscleNorm.includes('pecho') && /cruce/.test(nameNorm) && /bajo|abajo/.test(nameNorm)),
  },
  {
    slug: 'flexiones',
    match: (idNorm, nameNorm, muscleNorm) =>
      idNorm === 'flexiones' ||
      (muscleNorm.includes('pecho') && nameNorm === 'flexiones'),
  },
  {
    slug: 'press-inclinado-convergente',
    match: (idNorm, nameNorm, muscleNorm) =>
      idNorm === 'press-inclinado-convergente' ||
      (muscleNorm.includes('pecho') && /inclinado/.test(nameNorm) && /convergente/.test(nameNorm)),
  },
  {
    slug: 'press-pecho-convergente',
    match: (idNorm, nameNorm, muscleNorm) =>
      idNorm === 'press-de-pecho-convergente' ||
      idNorm === 'press-pecho-convergente' ||
      (muscleNorm.includes('pecho') && /convergente/.test(nameNorm) && !/inclinado/.test(nameNorm)),
  },
  {
    slug: 'press-inclinado-multipower',
    match: (idNorm, nameNorm, muscleNorm) =>
      idNorm === 'press-inclinado-en-multipower' ||
      idNorm === 'press-inclinado-multipower' ||
      (muscleNorm.includes('pecho') && /inclinado/.test(nameNorm) && /multipower|smith/.test(nameNorm)),
  },
  {
    slug: 'press-mancuernas',
    match: (idNorm, nameNorm, muscleNorm, equipNorm) =>
      idNorm === 'press-mancuernas' ||
      idNorm === 'press-plano-con-mancuernas' ||
      (muscleNorm.includes('pecho') &&
        equipNorm.includes('mancuerna') &&
        /press/.test(nameNorm) &&
        !/inclinado|apertura|cruce|pullover/.test(nameNorm)),
  },
];

export function resolveDualFramePair(
  exerciseId?: string,
  name = '',
  muscleGroup = '',
  equipment = ''
): [string, string] | null {
  const idN = norm(exerciseId);
  const nameN = norm(name);
  const muscleN = norm(muscleGroup);
  const equipN = norm(equipment);

  for (const entry of DUAL_FRAME_SLUGS) {
    if (entry.match(idN, nameN, muscleN, equipN)) {
      return [
        resolveAssetUrl(`exercises/${entry.slug}-1.jpg`),
        resolveAssetUrl(`exercises/${entry.slug}-2.jpg`),
      ];
    }
  }
  return null;
}

export function resolveMotionPattern(
  name = '',
  muscleGroup = '',
  equipment = ''
): MotionPattern {
  const n = norm(name);
  const g = norm(muscleGroup);
  const e = norm(equipment);

  if (g.includes('abdom') || g.includes('core') || /crunch|plancha|abdom|rueda|giro ruso|elevacion de piernas/.test(n)) {
    return 'core';
  }
  if (g.includes('bicep') || /curl/.test(n) && !/femoral|pierna/.test(n)) {
    return 'arm-curl';
  }
  if (g.includes('antebrazo')) {
    return 'arm-curl';
  }
  if (g.includes('tricep') || /tricep|frances|rompecraneos|patada|fondo|dip/.test(n)) {
    return 'arm-triceps';
  }
  if (g.includes('hombro')) {
    if (/press|militar|arnold|empuje|push/.test(n)) return 'vertical-push';
    return 'lateral-raise';
  }
  if (g.includes('pecho')) {
    if (/flexion|push up|push-up|lagartija|anillas/.test(n) || e.includes('peso corporal')) {
      return 'pushup';
    }
    return 'horizontal-push';
  }
  if (g.includes('espalda')) {
    if (/dominada|jalon|pulldown|pull-up|pull up|chin|pullover/.test(n) || e.includes('dominadas')) {
      return 'vertical-pull';
    }
    return 'horizontal-pull';
  }
  if (g.includes('glute') || /peso muerto|rumano|hip thrust|puente|elevacion de cadera|femoral|isquio|buenos dias|swing/.test(n)) {
    return 'hip-dominant';
  }
  if (g.includes('pierna') || /sentadilla|prensa|zancada|bulgara|extension de cuadriceps|hack|gemelo|pantorrilla/.test(n)) {
    return 'knee-dominant';
  }
  return 'horizontal-push';
}

interface BiomechanicalSvgProps {
  pattern: MotionPattern;
  musclesMap: Record<string, number>;
  phaseMode: AnimationPhaseMode;
}

function getMuscleFill(musclesMap: Record<string, number>, matchers: RegExp): string {
  let maxVal = 0;
  for (const [k, v] of Object.entries(musclesMap)) {
    if (matchers.test(norm(k))) {
      maxVal = Math.max(maxVal, v);
    }
  }
  if (maxVal >= 0.65) return '#FFFFFF';
  if (maxVal > 0) return 'rgba(228, 228, 231, 0.5)';
  return 'none';
}

/**
 * Modelo anatómico articulado en grafito mate (#111111) sobre negro profundo (#050505)
 * ejecutando el movimiento real por patrón biomecánico con fibras iluminadas en blanco titanio.
 */
const BiomechanicalRigSvg: React.FC<BiomechanicalSvgProps> = React.memo(
  ({ pattern, musclesMap, phaseMode }) => {
    const uid = useId().replace(/:/g, '');
    const bodyGrad = `bodyGrad_${uid}`;
    const equipGrad = `equipGrad_${uid}`;
    const glowFilter = `titaniumGlow_${uid}`;

    const chestFill = getMuscleFill(musclesMap, /pecho|chest|pectoral/);
    const shoulderFill = getMuscleFill(musclesMap, /hombro|shoulder|deltoid/);
    const backFill = getMuscleFill(musclesMap, /espalda|back|dorsal/);
    const bicepsFill = getMuscleFill(musclesMap, /bicep|antebrazo/);
    const tricepsFill = getMuscleFill(musclesMap, /tricep/);
    const absFill = getMuscleFill(musclesMap, /abdom|core/);
    const quadFill = getMuscleFill(musclesMap, /cuadricep|pierna/);
    const gluteFill = getMuscleFill(musclesMap, /glute/);
    const hamFill = getMuscleFill(musclesMap, /femoral|isquio|pierna/);

    const phaseClass =
      phaseMode === 0 ? 'phase-start' : phaseMode === 1 ? 'phase-peak' : 'phase-auto';

    return (
      <svg
        viewBox="0 0 320 260"
        xmlns="http://www.w3.org/2000/svg"
        className={`bio-rig-svg ${phaseClass}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bodyGrad} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2e2e34" />
            <stop offset="55%" stopColor="#16161a" />
            <stop offset="100%" stopColor="#0b0b0d" />
          </linearGradient>
          <linearGradient id={equipGrad} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3f3f46" />
            <stop offset="100%" stopColor="#18181b" />
          </linearGradient>
          <filter id={glowFilter} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Línea de suelo arquitectónica sutil */}
        <line x1="28" y1="234" x2="292" y2="234" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

        {/* 1. EMPUJE HORIZONTAL (Press en banco con barra / mancuernas) */}
        {pattern === 'horizontal-push' && (
          <g>
            {/* Banco plano arquitectónico */}
            <rect x="66" y="164" width="180" height="12" rx="4" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.12)" />
            <path d="M96 176 L88 232 M214 176 L224 232" stroke="#27272a" strokeWidth="7" strokeLinecap="round" />
            <line x1="78" y1="232" x2="104" y2="232" stroke="#3f3f46" strokeWidth="4" strokeLinecap="round" />
            <line x1="210" y1="232" x2="238" y2="232" stroke="#3f3f46" strokeWidth="4" strokeLinecap="round" />

            {/* Piernas apoyadas */}
            <path d="M120 154 C84 148 64 160 56 184 L48 228" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="18" strokeLinecap="round" />
            <path d="M40 230 L58 230" stroke="#27272a" strokeWidth="6" strokeLinecap="round" />

            {/* Torso y cabeza esculpidos sobre el banco */}
            <ellipse cx="228" cy="151" rx="16" ry="14" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.12)" />
            <path
              d="M116 146 C140 138 184 136 208 143 C214 152 212 162 200 163 L116 162 Z"
              fill={`url(#${bodyGrad})`}
              stroke="rgba(255,255,255,0.12)"
            />

            {/* Fibra pectoral iluminada en blanco titanio */}
            {chestFill !== 'none' && (
              <path
                d="M168 139 C184 137 200 140 206 149 C198 156 180 156 168 148 Z"
                fill={chestFill}
                filter={`url(#${glowFilter})`}
                className="bio-fiber-pulse"
              />
            )}

            {/* Brazo articulado + carga subiendo y bajando */}
            <g className="bio-anim-press-arm">
              <path d="M188 150 L182 122" stroke={`url(#${bodyGrad})`} strokeWidth="14" strokeLinecap="round" />
              {tricepsFill !== 'none' && (
                <path d="M189 148 L184 126" stroke={tricepsFill} strokeWidth="6" strokeLinecap="round" filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
              )}
              {shoulderFill !== 'none' && (
                <circle cx="192" cy="148" r="8" fill={shoulderFill} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
              )}
              <path d="M182 122 L180 86" stroke={`url(#${bodyGrad})`} strokeWidth="11" strokeLinecap="round" />
              {/* Mancuerna / Disco esculpido */}
              <circle cx="180" cy="78" r="19" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
              <circle cx="180" cy="78" r="6" fill="#09090b" stroke="rgba(255,255,255,0.25)" />
            </g>
          </g>
        )}

        {/* 2. FLEXIONES / EMPUJE EN SUELO */}
        {pattern === 'pushup' && (
          <g>
            <g className="bio-anim-pushup-body">
              {/* Cuerpo recto inclinado pivoteando en los pies */}
              <path d="M62 222 L134 190 L214 156" stroke={`url(#${bodyGrad})`} strokeWidth="18" strokeLinecap="round" />
              <ellipse cx="236" cy="148" rx="14" ry="13" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
              {chestFill !== 'none' && (
                <path d="M184 166 L212 154 L208 168 L182 176 Z" fill={chestFill} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
              )}
              {absFill !== 'none' && (
                <path d="M138 188 L174 173" stroke={absFill} strokeWidth="6" strokeLinecap="round" filter={`url(#${glowFilter})`} />
              )}
              {/* Brazo de empuje */}
              <path d="M206 160 L196 196 L212 228" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
              {tricepsFill !== 'none' && (
                <path d="M206 164 L198 192" stroke={tricepsFill} strokeWidth="5.5" strokeLinecap="round" filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
              )}
              {shoulderFill !== 'none' && (
                <circle cx="208" cy="158" r="8" fill={shoulderFill} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
              )}
            </g>
          </g>
        )}

        {/* 3. EMPUJE VERTICAL (Press militar / Press de hombros) */}
        {pattern === 'vertical-push' && (
          <g>
            {/* Silueta de frente esculpida */}
            <circle cx="160" cy="78" r="14" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
            <path d="M134 102 L186 102 L178 164 L142 164 Z" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.12)" />
            <path d="M146 164 L140 230 M174 164 L180 230" stroke={`url(#${bodyGrad})`} strokeWidth="16" strokeLinecap="round" />

            {/* Deltoides iluminados */}
            {shoulderFill !== 'none' && (
              <>
                <circle cx="132" cy="108" r="11" fill={shoulderFill} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
                <circle cx="188" cy="108" r="11" fill={shoulderFill} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
              </>
            )}

            {/* Brazos + Barra subiendo sobre la cabeza */}
            <g className="bio-anim-overhead">
              <path d="M132 108 L108 118 L112 72" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M188 108 L212 118 L208 72" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              {tricepsFill !== 'none' && (
                <>
                  <path d="M130 109 L112 116" stroke={tricepsFill} strokeWidth="5" strokeLinecap="round" filter={`url(#${glowFilter})`} />
                  <path d="M190 109 L208 116" stroke={tricepsFill} strokeWidth="5" strokeLinecap="round" filter={`url(#${glowFilter})`} />
                </>
              )}
              {/* Barra olímpica */}
              <line x1="78" y1="68" x2="242" y2="68" stroke="#e4e4e7" strokeWidth="3.5" strokeLinecap="round" />
              <rect x="74" y="54" width="10" height="28" rx="3" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.22)" />
              <rect x="236" y="54" width="10" height="28" rx="3" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.22)" />
            </g>
          </g>
        )}

        {/* 4. ELEVACIONES LATERALES / FRONTALES (Hombros) */}
        {pattern === 'lateral-raise' && (
          <g>
            <circle cx="160" cy="64" r="15" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
            <path d="M132 90 L188 90 L178 160 L142 160 Z" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.12)" />
            <path d="M148 160 L142 230 M172 160 L178 230" stroke={`url(#${bodyGrad})`} strokeWidth="16" strokeLinecap="round" />

            {/* Deltoides laterales brillantes */}
            <circle cx="130" cy="96" r="12" fill={shoulderFill !== 'none' ? shoulderFill : '#FFFFFF'} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
            <circle cx="190" cy="96" r="12" fill={shoulderFill !== 'none' ? shoulderFill : '#FFFFFF'} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />

            {/* Brazo izquierdo abriendo en arco */}
            <g className="bio-anim-lat-left">
              <path d="M130 96 L112 146 L104 172" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="92" y="168" width="20" height="10" rx="3" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.28)" />
            </g>

            {/* Brazo derecho abriendo en arco */}
            <g className="bio-anim-lat-right">
              <path d="M190 96 L208 146 L216 172" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="208" y="168" width="20" height="10" rx="3" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.28)" />
            </g>
          </g>
        )}

        {/* 5. TRACCIÓN VERTICAL (Dominadas / Jalón al pecho) */}
        {pattern === 'vertical-pull' && (
          <g>
            {/* Barra superior fija */}
            <line x1="62" y1="34" x2="258" y2="34" stroke="#d4d4d8" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="80" y1="34" x2="80" y2="234" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />
            <line x1="240" y1="34" x2="240" y2="234" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />

            {/* Cuerpo subiendo hacia la barra */}
            <g className="bio-anim-pullup">
              <path d="M114 36 L124 88 L136 108" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M206 36 L196 88 L184 108" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="160" cy="84" r="14" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
              <path d="M132 104 L188 104 L176 168 L144 168 Z" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.12)" />
              <path d="M148 168 L146 218 M172 168 L174 218" stroke={`url(#${bodyGrad})`} strokeWidth="14" strokeLinecap="round" />

              {/* Dorsales en V iluminados en blanco titanio */}
              <path
                d="M135 108 L158 118 L154 156 L142 146 Z M185 108 L162 118 L166 156 L178 146 Z"
                fill={backFill !== 'none' ? backFill : '#FFFFFF'}
                filter={`url(#${glowFilter})`}
                className="bio-fiber-pulse"
              />
              {bicepsFill !== 'none' && (
                <>
                  <path d="M124 84 L132 102" stroke={bicepsFill} strokeWidth="5.5" strokeLinecap="round" filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
                  <path d="M196 84 L188 102" stroke={bicepsFill} strokeWidth="5.5" strokeLinecap="round" filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
                </>
              )}
            </g>
          </g>
        )}

        {/* 6. TRACCIÓN HORIZONTAL (Remo con barra / mancuerna / polea) */}
        {pattern === 'horizontal-pull' && (
          <g>
            {/* Piernas firmes en bisagra */}
            <path d="M108 146 L124 188 L112 230" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M102 230 L126 230" stroke="#27272a" strokeWidth="6" strokeLinecap="round" />

            {/* Torso inclinado 45° */}
            <path d="M106 144 L198 104" stroke={`url(#${bodyGrad})`} strokeWidth="26" strokeLinecap="round" />
            <circle cx="220" cy="94" r="14" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />

            {/* Espalda dorsal iluminada */}
            <path
              d="M130 124 C154 112 178 102 194 98 C192 112 164 128 134 136 Z"
              fill={backFill !== 'none' ? backFill : '#FFFFFF'}
              filter={`url(#${glowFilter})`}
              className="bio-fiber-pulse"
            />

            {/* Brazo remando hacia la cadera */}
            <g className="bio-anim-row-arm">
              <path d="M190 108 L184 156 L178 192" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
              {bicepsFill !== 'none' && (
                <path d="M188 116 L184 148" stroke={bicepsFill} strokeWidth="5.5" strokeLinecap="round" filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
              )}
              <circle cx="178" cy="196" r="19" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.24)" strokeWidth="1.5" />
              <circle cx="178" cy="196" r="5.5" fill="#09090b" stroke="rgba(255,255,255,0.25)" />
            </g>
          </g>
        )}

        {/* 7. AISLAMIENTO DE BÍCEPS / ANTEBRAZO (Curl) */}
        {pattern === 'arm-curl' && (
          <g>
            {/* Torso de perfil erguido */}
            <circle cx="146" cy="58" r="15" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
            <path d="M132 82 C152 80 164 88 164 110 L158 168 L130 168 Z" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.12)" />
            <path d="M144 168 L142 230" stroke={`url(#${bodyGrad})`} strokeWidth="20" strokeLinecap="round" />

            {/* Húmero fijo al costado */}
            <path d="M148 96 L152 146" stroke={`url(#${bodyGrad})`} strokeWidth="15" strokeLinecap="round" />
            {/* Bíceps iluminado en blanco titanio */}
            <ellipse
              cx="155"
              cy="122"
              rx="7.5"
              ry="16"
              fill={bicepsFill !== 'none' ? bicepsFill : '#FFFFFF'}
              filter={`url(#${glowFilter})`}
              className="bio-fiber-pulse"
            />

            {/* Antebrazo flexionando hacia arriba con mancuerna */}
            <g className="bio-anim-curl-forearm">
              <path d="M152 146 L160 194" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" />
              <circle cx="162" cy="198" r="14" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
              <circle cx="162" cy="198" r="4" fill="#09090b" />
            </g>
          </g>
        )}

        {/* 8. AISLAMIENTO DE TRÍCEPS (Extensión en polea) */}
        {pattern === 'arm-triceps' && (
          <g>
            {/* Columna de polea alta */}
            <line x1="238" y1="24" x2="238" y2="234" stroke="#27272a" strokeWidth="6" />
            <circle cx="232" cy="36" r="8" fill="#3f3f46" stroke="rgba(255,255,255,0.22)" />

            {/* Atleta de perfil frente a la polea */}
            <circle cx="134" cy="60" r="15" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
            <path d="M120 84 C140 82 152 90 152 112 L148 168 L120 168 Z" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.12)" />
            <path d="M134 168 L132 230" stroke={`url(#${bodyGrad})`} strokeWidth="20" strokeLinecap="round" />

            {/* Brazo superior fijo + Tríceps iluminado */}
            <path d="M138 98 L148 144" stroke={`url(#${bodyGrad})`} strokeWidth="15" strokeLinecap="round" />
            <ellipse
              cx="138"
              cy="122"
              rx="7.5"
              ry="16"
              fill={tricepsFill !== 'none' ? tricepsFill : '#FFFFFF'}
              filter={`url(#${glowFilter})`}
              className="bio-fiber-pulse"
            />

            {/* Antebrazo empujando hacia abajo + cable */}
            <g className="bio-anim-triceps-forearm">
              <line x1="232" y1="36" x2="192" y2="128" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" strokeDasharray="3 3" />
              <path d="M148 144 L190 128" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" />
              <rect x="184" y="122" width="16" height="8" rx="3" fill="#e4e4e7" />
            </g>
          </g>
        )}

        {/* 9. DOMINANTE DE RODILLA (Sentadilla / Prensa / Zancadas) */}
        {pattern === 'knee-dominant' && (
          <g>
            <g className="bio-anim-squat">
              {/* Barra sobre trapecios */}
              <circle cx="152" cy="76" r="18" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.24)" strokeWidth="1.5" />
              <circle cx="152" cy="76" r="5" fill="#09090b" />
              {/* Cabeza y torso */}
              <circle cx="164" cy="52" r="14" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
              <path d="M154 74 L132 138" stroke={`url(#${bodyGrad})`} strokeWidth="24" strokeLinecap="round" />
              {/* Muslo y rodilla */}
              <path d="M132 138 L178 166" stroke={`url(#${bodyGrad})`} strokeWidth="20" strokeLinecap="round" />
              {/* Cuádriceps iluminado en blanco titanio */}
              <path
                d="M142 136 L176 156"
                stroke={quadFill !== 'none' ? quadFill : '#FFFFFF'}
                strokeWidth="9"
                strokeLinecap="round"
                filter={`url(#${glowFilter})`}
                className="bio-fiber-pulse"
              />
              {gluteFill !== 'none' && (
                <circle cx="126" cy="140" r="10" fill={gluteFill} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
              )}
              {/* Pantorrilla fija hacia el pie */}
              <path d="M178 166 L158 228" stroke={`url(#${bodyGrad})`} strokeWidth="15" strokeLinecap="round" />
            </g>
            <path d="M148 230 L176 230" stroke="#3f3f46" strokeWidth="6" strokeLinecap="round" />
          </g>
        )}

        {/* 10. DOMINANTE DE CADERA (Peso muerto / Rumano / Hip Thrust) */}
        {pattern === 'hip-dominant' && (
          <g>
            {/* Pierna fija en el suelo */}
            <path d="M126 140 L142 184 L134 228" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M124 230 L152 230" stroke="#3f3f46" strokeWidth="6" strokeLinecap="round" />

            {/* Glúteos y Femorales iluminados en blanco titanio */}
            <circle cx="122" cy="142" r="12" fill={gluteFill !== 'none' ? gluteFill : '#FFFFFF'} filter={`url(#${glowFilter})`} className="bio-fiber-pulse" />
            <path
              d="M122 152 L134 184"
              stroke={hamFill !== 'none' ? hamFill : '#FFFFFF'}
              strokeWidth="8"
              strokeLinecap="round"
              filter={`url(#${glowFilter})`}
              className="bio-fiber-pulse"
            />

            {/* Bisagra de torso + brazos sujetando la barra */}
            <g className="bio-anim-hinge">
              <path d="M126 140 L188 86" stroke={`url(#${bodyGrad})`} strokeWidth="24" strokeLinecap="round" />
              <circle cx="206" cy="70" r="14" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
              <path d="M180 94 L180 176" stroke={`url(#${bodyGrad})`} strokeWidth="12" strokeLinecap="round" />
              <circle cx="180" cy="186" r="22" fill={`url(#${equipGrad})`} stroke="rgba(255,255,255,0.24)" strokeWidth="1.5" />
              <circle cx="180" cy="186" r="6" fill="#09090b" stroke="rgba(255,255,255,0.25)" />
            </g>
          </g>
        )}

        {/* 11. CORE / ABDOMEN (Crunch / Elevación controlada) */}
        {pattern === 'core' && (
          <g>
            {/* Colchoneta minimalista */}
            <rect x="44" y="216" width="232" height="8" rx="4" fill="#18181b" stroke="rgba(255,255,255,0.1)" />

            {/* Piernas flexionadas estables */}
            <path d="M164 202 L212 162 L248 212" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />

            {/* Tronco en flexión abdominal */}
            <g className="bio-anim-crunch">
              <path d="M164 202 L94 186" stroke={`url(#${bodyGrad})`} strokeWidth="24" strokeLinecap="round" />
              <circle cx="72" cy="178" r="14" fill={`url(#${bodyGrad})`} stroke="rgba(255,255,255,0.14)" />
              <path d="M100 184 L82 158 L74 170" fill="none" stroke={`url(#${bodyGrad})`} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />

              {/* Recto abdominal iluminado en blanco titanio */}
              <path
                d="M150 192 C136 186 118 182 106 182"
                stroke={absFill !== 'none' ? absFill : '#FFFFFF'}
                strokeWidth="9"
                strokeLinecap="round"
                filter={`url(#${glowFilter})`}
                className="bio-fiber-pulse"
              />
            </g>
          </g>
        )}
      </svg>
    );
  }
);

BiomechanicalRigSvg.displayName = 'BiomechanicalRigSvg';

export const ExerciseAnimationPlayer: React.FC<ExerciseAnimationPlayerProps> = React.memo(
  ({
    exerciseId,
    name,
    muscleGroup = '',
    muscles,
    equipment,
    frame1,
    frame2,
    phaseMode: controlledPhase,
    onPhaseModeChange,
    showControls = false,
    showTechBadge = false,
    compact = false,
    className = '',
  }) => {
    const [internalPhase, setInternalPhase] = useState<AnimationPhaseMode>('auto');
    const [dualFrameFailed, setDualFrameFailed] = useState(false);

    const phaseMode = controlledPhase !== undefined ? controlledPhase : internalPhase;

    const setPhase = (next: AnimationPhaseMode) => {
      audioEngine.play('click');
      if (controlledPhase === undefined) setInternalPhase(next);
      onPhaseModeChange?.(next);
    };

    const resolvedCatalog = useMemo(() => {
      if (frame1 && frame2 && muscleGroup && equipment && muscles && muscles.length > 0) return null;
      return (
        (exerciseId ? findCatalogExercise(exerciseId, muscleGroup) : undefined) ||
        findCatalogExercise(name, muscleGroup) ||
        null
      );
    }, [exerciseId, name, muscleGroup, equipment, muscles, frame1, frame2]);

    const finalMuscleGroup = muscleGroup || resolvedCatalog?.muscleGroup || 'Pecho';
    const finalEquipment = equipment || resolvedCatalog?.equipment || 'Fuerza';
    const finalName = resolvedCatalog?.name || name;
    const finalId = resolvedCatalog?.id || exerciseId || name;

    const visual = useMemo(
      () =>
        getAnatomicalExerciseVisual({
          id: finalId,
          name: finalName,
          muscleGroup: finalMuscleGroup,
          muscles: muscles && muscles.length > 0 ? muscles : resolvedCatalog?.muscles,
          primaryMuscles: resolvedCatalog?.primaryMuscles,
          equipment: finalEquipment,
        }),
      [finalId, finalName, finalMuscleGroup, muscles, resolvedCatalog, finalEquipment]
    );

    const dualPair = useMemo<[string, string] | null>(() => {
      const explicitF1 = frame1 || resolvedCatalog?.frame1;
      const explicitF2 = frame2 || resolvedCatalog?.frame2;
      if (explicitF1 && explicitF2) {
        return [resolveAssetUrl(explicitF1), resolveAssetUrl(explicitF2)];
      }
      return resolveDualFramePair(finalId, finalName, finalMuscleGroup, finalEquipment);
    }, [frame1, frame2, resolvedCatalog, finalId, finalName, finalMuscleGroup, finalEquipment]);

    const dualPairKey = dualPair ? `${dualPair[0]}|${dualPair[1]}` : '';
    useEffect(() => {
      setDualFrameFailed(false);
    }, [dualPairKey]);

    const motionPattern = useMemo(
      () => resolveMotionPattern(finalName, finalMuscleGroup, finalEquipment),
      [finalName, finalMuscleGroup, finalEquipment]
    );

    const useDualFrames = Boolean(dualPair && !dualFrameFailed);

    return (
      <div className={`exercise-anim-player ${compact ? 'compact' : ''} ${className}`.trim()}>
        <div className="exercise-anim-stage">
          <div className="anatomical-render-glow" />

          {useDualFrames && dualPair ? (
            <div
              className={`dual-frame-stack ${
                phaseMode === 0 ? 'phase-start' : phaseMode === 1 ? 'phase-peak' : 'phase-auto'
              }`}
            >
              <img
                src={dualPair[0]}
                alt={`${finalName} — Fase 1 Inicio`}
                loading="lazy"
                decoding="async"
                onError={() => setDualFrameFailed(true)}
                className="dual-frame-img frame-1"
              />
              <img
                src={dualPair[1]}
                alt={`${finalName} — Fase 2 Ejecución`}
                loading="lazy"
                decoding="async"
                onError={() => setDualFrameFailed(true)}
                className="dual-frame-img frame-2"
              />
            </div>
          ) : (
            <BiomechanicalRigSvg
              pattern={motionPattern}
              musclesMap={visual.musclesMap}
              phaseMode={phaseMode}
            />
          )}

          {showTechBadge && (
            <span className="anatomical-tech-badge">{visual.techBadge}</span>
          )}
        </div>

        {showControls && (
          <div className="exercise-phase-selector" role="tablist" aria-label="Fases de ejecución">
            <button
              type="button"
              role="tab"
              aria-selected={phaseMode === 0}
              className={`exercise-phase-btn ${phaseMode === 0 ? 'active' : ''}`}
              onClick={() => setPhase(0)}
            >
              01 INICIO
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={phaseMode === 1}
              className={`exercise-phase-btn ${phaseMode === 1 ? 'active' : ''}`}
              onClick={() => setPhase(1)}
            >
              02 EJECUCIÓN
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={phaseMode === 'auto'}
              className={`exercise-phase-btn ${phaseMode === 'auto' ? 'active' : ''}`}
              onClick={() => setPhase('auto')}
            >
              AUTO
            </button>
          </div>
        )}
      </div>
    );
  }
);

ExerciseAnimationPlayer.displayName = 'ExerciseAnimationPlayer';
