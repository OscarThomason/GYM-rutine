import React, { useState, useEffect, useMemo } from 'react';
import type { CatalogExercise } from '../../core/types';
import {
  getAnatomicalExerciseVisual,
  summarizeBiomechanicsLine,
  summarizeExecutionSteps,
  summarizeKeyTip,
} from '../../core/utils/exercisePresentation';
import { FullBodyAnatomyMap } from '../../design-system/biomechanics/FullBodyAnatomyMap';
import {
  ExerciseAnimationPlayer,
  IconCheck,
  type AnimationPhaseMode,
} from '../../design-system/primitives';

export interface ExerciseDetailModalProps {
  exercise: CatalogExercise | null;
  routinesUsing: string[];
  countInCart: number;
  justAdded: boolean;
  onAddToCart: (ex: CatalogExercise) => void;
  onClose: () => void;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  routinesUsing,
  countInCart,
  justAdded,
  onAddToCart,
  onClose,
}) => {
  const [phaseMode, setPhaseMode] = useState<AnimationPhaseMode>('auto');

  const visual = useMemo(
    () => (exercise ? getAnatomicalExerciseVisual(exercise) : null),
    [exercise]
  );

  const summaryLine = useMemo(
    () => (exercise ? summarizeBiomechanicsLine(exercise) : ''),
    [exercise]
  );

  const steps = useMemo(
    () => (exercise ? summarizeExecutionSteps(exercise.instructions || [], exercise) : []),
    [exercise]
  );

  const keyTip = useMemo(
    () => (exercise ? summarizeKeyTip(exercise.tips) : null),
    [exercise]
  );

  useEffect(() => {
    setPhaseMode('auto');
  }, [exercise?.id]);

  useEffect(() => {
    if (!exercise) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exercise, onClose]);

  if (!exercise || !visual) return null;

  return (
    <div
      className="floating-detail-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="exercise-detail-modal" role="dialog" aria-modal="true" aria-label={exercise.name}>
        {/* Cabecera fija minimalista */}
        <header className="exercise-detail-header">
          <div style={{ minWidth: 0, flex: 1 }}>
            <span className="section-kicker" style={{ marginBottom: 4 }}>
              {exercise.muscleGroup.toUpperCase()} • {exercise.equipment.toUpperCase()}
              {exercise.englishName ? ` • ${exercise.englishName}` : ''}
            </span>
            <h2 className="exercise-detail-title">{exercise.name}</h2>
            {routinesUsing.length > 0 && (
              <div className="in-use-line" style={{ marginTop: 6 }}>
                <span>En uso:</span>
                <strong>{routinesUsing.join(' · ')}</strong>
              </div>
            )}
          </div>

          <div className="exercise-detail-header-actions">
            <button
              type="button"
              className={`btn-cart-plus ${justAdded || countInCart > 0 ? 'in-cart' : ''}`}
              style={{ width: 38, height: 38, fontSize: 18 }}
              title="Añadir a la bandeja de rutina"
              aria-label="Añadir a la bandeja de rutina"
              onClick={() => onAddToCart(exercise)}
            >
              {justAdded ? <IconCheck size={16} /> : '+'}
              {countInCart > 0 && !justAdded && (
                <span className="btn-cart-plus-badge">{countInCart}</span>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle"
              title="Cerrar (ESC)"
              className="accordion-close-btn"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </header>

        {/* Cuerpo en 2 Columnas Limpias (Apilado vertical en móvil < 768px) */}
        <div className="exercise-detail-body">
          {/* COLUMNA IZQUIERDA: Visor de Movimiento Dual-Frame / SVG + Mapa Muscular */}
          <div className="exercise-detail-left">
            <ExerciseAnimationPlayer
              exerciseId={exercise.id}
              name={exercise.name}
              muscleGroup={exercise.muscleGroup}
              muscles={exercise.muscles}
              equipment={exercise.equipment}
              frame1={exercise.frame1}
              frame2={exercise.frame2}
              phaseMode={phaseMode}
              onPhaseModeChange={setPhaseMode}
              showControls={true}
              showTechBadge={true}
              className="detail-hero-player"
            />

            {/* Panel "Músculos Trabajados" (Mini Mapa Anatómico Primario + Secundario) */}
            <div className="exercise-muscles-panel">
              <div className="exercise-muscles-map-col">
                <FullBodyAnatomyMap
                  mode="heatmap"
                  musclesWorked={visual.musclesMap}
                  brighter={true}
                />
              </div>

              <div className="exercise-muscles-info-col">
                <span className="section-kicker" style={{ marginBottom: 8 }}>
                  MÚSCULOS TRABAJADOS
                </span>

                <div className="exercise-muscle-group-block">
                  <span className="exercise-muscle-tier-label">
                    <span className="muscle-dot-primary" /> PRIMARIO
                  </span>
                  <div className="exercise-muscle-tags">
                    {visual.primaryMuscles.map((m) => (
                      <span key={m} className="exercise-muscle-chip primary">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                {visual.secondaryMuscles.length > 0 && (
                  <div className="exercise-muscle-group-block">
                    <span className="exercise-muscle-tier-label">
                      <span className="muscle-dot-secondary" /> SECUNDARIOS
                    </span>
                    <div className="exercise-muscle-tags">
                      {visual.secondaryMuscles.map((m) => (
                        <span key={m} className="exercise-muscle-chip secondary">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA: Guía Ejecutiva Ultra-Resumida (1 línea + 3/4 pasos clave) */}
          <div className="exercise-detail-right">
            <div className="exercise-biomech-summary">
              <span className="section-kicker" style={{ marginBottom: 6 }}>
                OBJETIVO BIOMECÁNICO
              </span>
              <p className="exercise-biomech-line">{summaryLine}</p>
            </div>

            <div className="exercise-steps-section">
              <span className="section-kicker" style={{ marginBottom: 10 }}>
                EJECUCIÓN CLAVE • {steps.length} PASOS
              </span>

              <div className="exercise-steps-list">
                {steps.map((step) => (
                  <div key={step.index} className="exercise-step-card">
                    <span className="exercise-step-num tabular-nums">{step.index}</span>
                    <div className="exercise-step-content">
                      <span className="exercise-step-phase">{step.phase}</span>
                      <p className="exercise-step-text">{step.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {keyTip && (
              <div className="exercise-key-tip">
                <span className="section-kicker" style={{ marginBottom: 4 }}>
                  CLAVE TÉCNICA
                </span>
                <p>{keyTip}</p>
              </div>
            )}
          </div>
        </div>

        {/* Pie fijo con acción principal */}
        <footer className="exercise-detail-footer">
          <span className="exercise-detail-footer-meta tabular-nums">
            {exercise.default_sets ?? 3} SERIES SUGERIDAS · {exercise.default_reps ?? 10} REPS · {exercise.default_rest ?? 60}S DESCANSO
          </span>

          <button
            type="button"
            className="btn-cart-configure"
            onClick={() => onAddToCart(exercise)}
          >
            {justAdded
              ? '✓ Añadido a la bandeja'
              : countInCart > 0
              ? `+ Añadir otra vez (${countInCart} en bandeja)`
              : '+ Añadir a la bandeja'}
          </button>
        </footer>
      </div>
    </div>
  );
};
