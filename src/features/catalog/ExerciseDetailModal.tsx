import React, { useState, useEffect, useMemo } from 'react';
import type { CatalogExercise } from '../../core/types';
import {
  getExerciseVisual,
  summarizeBiomechanicsLine,
  summarizeExecutionSteps,
  summarizeKeyTip,
} from '../../core/utils/exercisePresentation';
import { FullBodyAnatomyMap } from '../../design-system/biomechanics/FullBodyAnatomyMap';
import { IconCheck } from '../../design-system/primitives';
import { audioEngine } from '../../core/audio/audioEngine';

export interface ExerciseDetailModalProps {
  exercise: CatalogExercise | null;
  routinesUsing: string[];
  countInCart: number;
  justAdded: boolean;
  onAddToCart: (ex: CatalogExercise) => void;
  onClose: () => void;
}

type PhaseMode = 'auto' | 0 | 1;

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  routinesUsing,
  countInCart,
  justAdded,
  onAddToCart,
  onClose,
}) => {
  const [phaseMode, setPhaseMode] = useState<PhaseMode>('auto');
  const [autoTick, setAutoTick] = useState(0);
  const [frameFailed, setFrameFailed] = useState(false);

  const visual = useMemo(
    () => (exercise ? getExerciseVisual(exercise) : null),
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

  // Reiniciar fase y error al cambiar de ejercicio
  useEffect(() => {
    setPhaseMode('auto');
    setAutoTick(0);
    setFrameFailed(false);
  }, [exercise?.id]);

  // Cierre con Escape
  useEffect(() => {
    if (!exercise) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exercise, onClose]);

  // Alternancia suave de fases 01 INICIO <-> 02 EJECUCIÓN en modo AUTO
  const hasTwoPhases = Boolean(visual && visual.frames.length >= 2);
  useEffect(() => {
    if (!exercise || phaseMode !== 'auto' || !hasTwoPhases || frameFailed) return;
    const timer = window.setInterval(() => {
      setAutoTick((t) => (t === 0 ? 1 : 0));
    }, 950);
    return () => window.clearInterval(timer);
  }, [exercise, phaseMode, hasTwoPhases, frameFailed]);

  if (!exercise || !visual) return null;

  const activeFrameIndex = phaseMode === 'auto' ? (hasTwoPhases ? autoTick : 0) : phaseMode;
  const activeFrameUrl = !frameFailed ? visual.frames[activeFrameIndex] || visual.frames[0] || null : null;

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
          {/* COLUMNA IZQUIERDA: Visor Visual + Mapa Anatómico de Músculos Trabajados */}
          <div className="exercise-detail-left">
            {/* 1. Visor Principal del Movimiento */}
            <div className="exercise-detail-viewer">
              {activeFrameUrl ? (
                <img
                  src={activeFrameUrl}
                  alt={`${exercise.name} — fase ${activeFrameIndex + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => setFrameFailed(true)}
                  className="exercise-detail-viewer-img"
                />
              ) : (
                <img
                  src={visual.sculpturalFallbackImage}
                  alt={exercise.name}
                  className="exercise-detail-viewer-img sculptural"
                />
              )}

              <span className="exercise-detail-phase-tag tabular-nums">
                {activeFrameIndex === 0 ? '01 INICIO' : '02 EJECUCIÓN'}
              </span>
            </div>

            {/* Selector minimalista de fases */}
            {hasTwoPhases && !frameFailed && (
              <div className="exercise-phase-selector" role="tablist" aria-label="Fases del movimiento">
                <button
                  type="button"
                  role="tab"
                  aria-selected={phaseMode === 0}
                  className={`exercise-phase-btn ${phaseMode === 0 ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.play('click');
                    setPhaseMode(0);
                  }}
                >
                  01 INICIO
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={phaseMode === 1}
                  className={`exercise-phase-btn ${phaseMode === 1 ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.play('click');
                    setPhaseMode(1);
                  }}
                >
                  02 EJECUCIÓN
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={phaseMode === 'auto'}
                  className={`exercise-phase-btn ${phaseMode === 'auto' ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.play('click');
                    setPhaseMode('auto');
                  }}
                >
                  AUTO
                </button>
              </div>
            )}

            {/* 2. Panel "Músculos Trabajados" (Mini Mapa Anatómico Primario + Secundario) */}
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
            {/* Frase biomecánica clave de 1 línea */}
            <div className="exercise-biomech-summary">
              <span className="section-kicker" style={{ marginBottom: 6 }}>
                OBJETIVO BIOMECÁNICO
              </span>
              <p className="exercise-biomech-line">{summaryLine}</p>
            </div>

            {/* Ejecución condensada en 3-4 tarjetas escaneables en < 5 segundos */}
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

            {/* Clave técnica condensada (1 línea opcional) */}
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
