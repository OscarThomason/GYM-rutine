import React, { useId } from 'react';
import type { BodyMeasurements } from '../../core/types';
import { resolveAssetUrl } from '../../core/utils/assets';

export type MuscleZoneKey =
  | 'pecho'
  | 'espalda'
  | 'hombros'
  | 'biceps'
  | 'triceps'
  | 'antebrazos'
  | 'abdominales'
  | 'cuadriceps'
  | 'gluteos'
  | 'femorales';

export interface MeasurementCallout {
  key: keyof BodyMeasurements;
  label: string;
  zone: MuscleZoneKey | null;
  anchorX: number;
  anchorY: number;
  elbowX: number;
  labelX: number;
  labelY: number;
  align: 'left' | 'right';
}

// Coordenadas calibradas al píxel exacto sobre public/muscles/full-body-map.png (764 × 1024)
const MUSCLE_ZONE_PATHS: Record<MuscleZoneKey, string[]> = {
  pecho: [
    'M194,186 C162,178 122,180 102,210 C98,244 116,278 154,280 C180,282 194,264 196,242 Z',
    'M202,186 C234,178 274,180 294,210 C298,244 280,278 242,280 C216,282 202,264 200,242 Z',
  ],
  hombros: [
    'M118,176 C80,180 60,206 58,248 C68,268 88,266 102,244 C112,224 122,196 118,176 Z',
    'M278,176 C316,180 336,206 338,248 C328,268 308,266 294,244 C284,224 274,196 278,176 Z',
    'M492,178 C456,182 434,208 432,248 C446,262 470,258 486,238 C498,218 500,196 492,178 Z',
    'M658,178 C694,182 716,208 718,248 C704,262 680,258 664,238 C652,218 650,196 658,178 Z',
  ],
  biceps: [
    'M96,246 C68,254 50,284 48,328 C56,356 80,360 94,334 C104,306 108,272 96,246 Z',
    'M300,246 C328,254 346,284 348,328 C340,356 316,360 302,334 C292,306 288,272 300,246 Z',
  ],
  triceps: [
    'M476,244 C446,256 422,294 416,346 C432,362 454,354 470,322 C482,292 486,262 476,244 Z',
    'M674,244 C704,256 728,294 734,346 C718,362 696,354 680,322 C668,292 664,262 674,244 Z',
  ],
  antebrazos: [
    'M52,332 C32,364 16,410 14,460 C30,468 50,452 62,416 C74,382 76,352 52,332 Z',
    'M344,332 C364,364 380,410 382,460 C366,468 346,452 334,416 C322,382 320,352 344,332 Z',
    'M422,338 C404,374 394,420 398,466 C416,470 432,450 442,412 C450,380 448,354 422,338 Z',
    'M728,338 C746,374 756,420 752,466 C734,470 718,450 708,412 C700,380 702,354 728,338 Z',
  ],
  abdominales: [
    'M158,272 C178,264 218,264 238,272 C248,324 244,398 222,450 C208,462 188,462 174,450 C152,398 148,324 158,272 Z',
  ],
  espalda: [
    'M560,126 L590,126 L652,182 L676,238 C672,298 652,354 618,378 L582,362 L568,362 L532,378 C498,354 478,298 474,238 L498,182 Z',
  ],
  cuadriceps: [
    'M132,446 C98,494 90,578 104,662 C118,696 154,704 174,674 C192,624 190,520 162,446 Z',
    'M264,446 C298,494 306,578 292,662 C278,696 242,704 222,674 C204,624 206,520 234,446 Z',
  ],
  gluteos: [
    'M510,398 C480,430 474,490 500,528 C526,544 564,532 576,498 C578,456 556,408 510,398 Z',
    'M640,398 C670,430 676,490 650,528 C624,544 586,532 574,498 C572,456 594,408 640,398 Z',
  ],
  femorales: [
    'M496,518 C478,576 482,658 502,714 C524,724 550,708 564,664 C576,608 574,546 554,512 Z',
    'M654,518 C672,576 668,658 648,714 C626,724 600,708 586,664 C574,608 576,546 596,512 Z',
  ],
};

// Coordenadas en lienzo extendido (-190..954 × 0..1024) para que ninguna etiqueta ni línea choque con la silueta
const MEASUREMENT_CALLOUTS: MeasurementCallout[] = [
  { key: 'neck', label: 'CUELLO', zone: null, anchorX: 196, anchorY: 146, elbowX: -24, labelX: -180, labelY: 118, align: 'left' },
  { key: 'shoulders', label: 'HOMBROS', zone: 'hombros', anchorX: 88, anchorY: 204, elbowX: -24, labelX: -180, labelY: 204, align: 'left' },
  { key: 'chest', label: 'PECHO', zone: 'pecho', anchorX: 158, anchorY: 238, elbowX: -24, labelX: -180, labelY: 292, align: 'left' },
  { key: 'arm_left', label: 'BRAZOS', zone: 'biceps', anchorX: 72, anchorY: 306, elbowX: -24, labelX: -180, labelY: 382, align: 'left' },
  { key: 'waist', label: 'CINTURA', zone: 'abdominales', anchorX: 168, anchorY: 392, elbowX: -24, labelX: -180, labelY: 474, align: 'left' },
  { key: 'thigh_left', label: 'MUSLOS', zone: 'cuadriceps', anchorX: 142, anchorY: 562, elbowX: -24, labelX: -180, labelY: 586, align: 'left' },

  { key: 'back', label: 'ESPALDA', zone: 'espalda', anchorX: 616, anchorY: 252, elbowX: 788, labelX: 944, labelY: 208, align: 'right' },
  { key: 'forearm_left', label: 'ANTEBRAZO', zone: 'antebrazos', anchorX: 730, anchorY: 404, elbowX: 788, labelX: 944, labelY: 368, align: 'right' },
  { key: 'hips', label: 'CADERA', zone: 'gluteos', anchorX: 636, anchorY: 472, elbowX: 788, labelX: 944, labelY: 486, align: 'right' },
  { key: 'calf_left', label: 'PANTORRILLA', zone: null, anchorX: 656, anchorY: 790, elbowX: 788, labelX: 944, labelY: 784, align: 'right' },
];

export function resolveActiveZones(musclesWorked: Record<string, number>): Record<MuscleZoneKey, number> {
  const zones: Record<MuscleZoneKey, number> = {
    pecho: 0,
    espalda: 0,
    hombros: 0,
    biceps: 0,
    triceps: 0,
    antebrazos: 0,
    abdominales: 0,
    cuadriceps: 0,
    gluteos: 0,
    femorales: 0,
  };

  for (const [rawKey, rawVal] of Object.entries(musclesWorked || {})) {
    const val = Math.min(1, Math.max(0, rawVal));
    if (val <= 0) continue;
    const k = rawKey
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    if (/pecho|chest|pectoral/.test(k)) zones.pecho = Math.max(zones.pecho, val);
    if (/espalda|back|dorsal|lat|trap/.test(k)) zones.espalda = Math.max(zones.espalda, val);
    if (/hombro|shoulder|deltoid/.test(k)) zones.hombros = Math.max(zones.hombros, val);
    if (/bicep/.test(k)) zones.biceps = Math.max(zones.biceps, val);
    if (/tricep/.test(k)) zones.triceps = Math.max(zones.triceps, val);
    if (/antebrazo|forearm/.test(k)) zones.antebrazos = Math.max(zones.antebrazos, val);
    if (/abdom|abs|core|oblic/.test(k)) zones.abdominales = Math.max(zones.abdominales, val);
    if (/cuadricep|quad/.test(k)) zones.cuadriceps = Math.max(zones.cuadriceps, val);
    if (/glute/.test(k)) zones.gluteos = Math.max(zones.gluteos, val);
    if (/femoral|isquio|hamstring/.test(k)) zones.femorales = Math.max(zones.femorales, val);
    if (/pierna|legs/.test(k)) {
      zones.cuadriceps = Math.max(zones.cuadriceps, val);
      zones.femorales = Math.max(zones.femorales, val);
    }
  }

  return zones;
}

export interface FullBodyAnatomyMapProps {
  mode: 'heatmap' | 'measurements';
  musclesWorked?: Record<string, number>;
  measurements?: BodyMeasurements;
  activeMeasurementKey?: keyof BodyMeasurements | null;
  onSelectMeasurement?: (key: keyof BodyMeasurements) => void;
  compact?: boolean;
  brighter?: boolean;
  className?: string;
}

export const FullBodyAnatomyMap: React.FC<FullBodyAnatomyMapProps> = React.memo(
  ({
    mode,
    musclesWorked = {},
    measurements,
    activeMeasurementKey = null,
    onSelectMeasurement,
    compact = false,
    brighter = false,
    className = '',
  }) => {
    const uid = useId().replace(/:/g, '');
    const maskId = `muscleMask_${uid}`;
    const secondaryMaskId = `muscleMaskSec_${uid}`;
    const blurId = `muscleBlur_${uid}`;

    const activeZones = resolveActiveZones(musclesWorked);
    const activeMeasurementZone = activeMeasurementKey
      ? MEASUREMENT_CALLOUTS.find((c) => c.key === activeMeasurementKey)?.zone || null
      : null;

    const primaryKeys = (Object.keys(MUSCLE_ZONE_PATHS) as MuscleZoneKey[]).filter((key) =>
      mode === 'heatmap' ? activeZones[key] >= 0.65 : activeMeasurementZone === key
    );

    const secondaryKeys =
      mode === 'heatmap'
        ? (Object.keys(MUSCLE_ZONE_PATHS) as MuscleZoneKey[]).filter(
            (key) => activeZones[key] > 0 && activeZones[key] < 0.65
          )
        : [];

    const hasPrimaryHighlights = primaryKeys.length > 0;
    const hasSecondaryHighlights = secondaryKeys.length > 0;
    const isMeasurements = mode === 'measurements';
    const fullBodyMapSrc = resolveAssetUrl('muscles/full-body-map.png');

    return (
      <div
        className={`full-body-map-stage ${isMeasurements ? 'measurements-mode' : ''} ${
          compact ? 'compact' : ''
        } ${className}`.trim()}
      >
        {/* En modo heatmap se usa img base + svg superpuesto en 764×1024 */}
        {!isMeasurements && (
          <img
            src={fullBodyMapSrc}
            alt="Mapa anatómico corporal frontal y posterior"
            className="full-body-map-base"
            style={{
              opacity: brighter ? 0.44 : 0.3,
              filter: brighter
                ? 'brightness(1.05) contrast(1.22)'
                : 'brightness(0.68) contrast(0.95)',
            }}
          />
        )}

        <svg
          viewBox={isMeasurements ? '-190 0 1144 1024' : '0 0 764 1024'}
          xmlns="http://www.w3.org/2000/svg"
          className="full-body-map-overlay"
          aria-label={mode === 'heatmap' ? 'Músculos trabajados' : 'Mapa interactivo de medidas'}
        >
          <defs>
            <filter id={blurId} x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="10" />
            </filter>
            <mask id={maskId}>
              <rect x="0" y="0" width="764" height="1024" fill="black" />
              <g filter={`url(#${blurId})`}>
                {primaryKeys.map((zoneKey) =>
                  MUSCLE_ZONE_PATHS[zoneKey].map((d, idx) => (
                    <path key={`${zoneKey}_m_${idx}`} d={d} fill="white" />
                  ))
                )}
              </g>
            </mask>
            <mask id={secondaryMaskId}>
              <rect x="0" y="0" width="764" height="1024" fill="black" />
              <g filter={`url(#${blurId})`}>
                {secondaryKeys.map((zoneKey) =>
                  MUSCLE_ZONE_PATHS[zoneKey].map((d, idx) => (
                    <path key={`${zoneKey}_ms_${idx}`} d={d} fill="white" />
                  ))
                )}
              </g>
            </mask>
          </defs>

          {/* En modo measurements, renderizamos la base dentro del mismo SVG para alineación exacta con los márgenes de texto */}
          {isMeasurements && (
            <image
              href={fullBodyMapSrc}
              x="0"
              y="0"
              width="764"
              height="1024"
              preserveAspectRatio="xMidYMid meet"
              style={{
                opacity: 0.56,
                mixBlendMode: 'lighten',
                filter: 'brightness(0.86) contrast(1.14)',
              }}
            />
          )}

          {/* Músculos secundarios en gris luminoso suave */}
          {hasSecondaryHighlights && (
            <g
              mask={`url(#${secondaryMaskId})`}
              style={{ opacity: 0.52, mixBlendMode: 'lighten' }}
            >
              <image
                href={fullBodyMapSrc}
                x="0"
                y="0"
                width="764"
                height="1024"
                preserveAspectRatio="xMidYMid meet"
                style={{ filter: 'brightness(1.12) contrast(1.12)' }}
              />
              {secondaryKeys.map((zoneKey) =>
                MUSCLE_ZONE_PATHS[zoneKey].map((d, idx) => (
                  <path
                    key={`${zoneKey}_sec_glow_${idx}`}
                    d={d}
                    fill="rgba(212,212,216,0.16)"
                  />
                ))
              )}
            </g>
          )}

          {/* Músculos primarios revelados en blanco titanio brillante (#FFFFFF) */}
          {hasPrimaryHighlights && (
            <g
              className="full-body-titanium-layer"
              mask={`url(#${maskId})`}
              style={
                brighter || isMeasurements
                  ? { filter: 'drop-shadow(0 0 12px rgba(255, 255, 255, 0.78))' }
                  : undefined
              }
            >
              <image
                href={fullBodyMapSrc}
                x="0"
                y="0"
                width="764"
                height="1024"
                preserveAspectRatio="xMidYMid meet"
                style={{
                  filter: brighter
                    ? 'brightness(1.5) contrast(1.28)'
                    : 'brightness(1.36) contrast(1.24)',
                }}
              />
              {primaryKeys.map((zoneKey) =>
                MUSCLE_ZONE_PATHS[zoneKey].map((d, idx) => (
                  <path
                    key={`${zoneKey}_glow_${idx}`}
                    d={d}
                    fill={brighter ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.22)'}
                  />
                ))
              )}
            </g>
          )}

          {/* Líneas guía minimalistas fuera de la silueta (cero colisiones con texto ni bordes) */}
          {isMeasurements && measurements && (
            <g>
              {MEASUREMENT_CALLOUTS.map((pt) => {
                const isActive = activeMeasurementKey === pt.key;
                const val = measurements[pt.key] ?? 0;
                const strokeColor = isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.32)';
                const textColor = isActive ? '#FFFFFF' : '#A1A1AA';

                return (
                  <g
                    key={pt.key}
                    onClick={() => onSelectMeasurement?.(pt.key)}
                    style={{ cursor: onSelectMeasurement ? 'pointer' : 'default' }}
                  >
                    <polyline
                      points={`${pt.anchorX},${pt.anchorY} ${pt.elbowX},${pt.labelY} ${pt.labelX},${pt.labelY}`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isActive ? '1.9' : '1.15'}
                    />
                    <circle
                      cx={pt.anchorX}
                      cy={pt.anchorY}
                      r={isActive ? 6 : 4}
                      fill={isActive ? '#FFFFFF' : '#050505'}
                      stroke="#FFFFFF"
                      strokeWidth="1.6"
                    />
                    <text
                      x={pt.labelX}
                      y={pt.labelY - 10}
                      textAnchor={pt.align === 'left' ? 'start' : 'end'}
                      fill={textColor}
                      fontFamily="'IBM Plex Mono', monospace"
                      fontSize="14"
                      fontWeight={isActive ? '600' : '500'}
                      letterSpacing="1.6"
                    >
                      {pt.label}
                    </text>
                    <text
                      x={pt.labelX}
                      y={pt.labelY + 24}
                      textAnchor={pt.align === 'left' ? 'start' : 'end'}
                      fill="#FFFFFF"
                      fontFamily="'IBM Plex Mono', monospace"
                      fontSize="19"
                      fontWeight="600"
                    >
                      {val} cm
                    </text>
                  </g>
                );
              })}
            </g>
          )}
        </svg>
      </div>
    );
  }
);

FullBodyAnatomyMap.displayName = 'FullBodyAnatomyMap';
