import React, { useState, useEffect, useMemo } from 'react';
import type { CatalogExercise, Routine } from '../../core/types';
import { findCatalogExercise } from '../../core/storage/storage';
import { useRoutines } from '../../store/RoutineContext';
import { useSession } from '../../store/SessionContext';
import { ExerciseSetLogger } from '../workout/ExerciseSetLogger';
import { ExerciseMedia } from '../../design-system/biomechanics/ExerciseMedia';
import { resolveAssetUrl } from '../../core/utils/assets';
import {
  AccordionCarousel,
  type AccordionItemData,
} from '../../design-system/primitives/AccordionCarousel';
import {
  IconPause,
  IconPencil,
  IconPlay,
  IconPlus,
  IconSquare,
} from '../../design-system/primitives';
import { audioEngine } from '../../core/audio/audioEngine';

interface RoutineDetailViewProps {
  routineId: string;
  onBack: () => void;
  onEditRoutine: (routine: Routine) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const RoutineDetailView: React.FC<RoutineDetailViewProps> = ({
  routineId,
  onBack,
  onEditRoutine,
}) => {
  const {
    getRoutineById,
    reorderRoutineBlocks,
    replaceExerciseInRoutine,
    addCatalogExerciseToRoutine,
    searchCatalog,
  } = useRoutines();

  const {
    session,
    startSession,
    toggleSessionPause,
    addExerciseToActiveSession,
    setActiveBlockIndex,
    reorderSessionBlocks,
    adjustRestTimer,
    toggleRestPause,
    skipRestTimer,
    finishSession,
  } = useSession();

  const routine = getRoutineById(routineId);

  const [selectedBlockIdx, setSelectedBlockIdx] = useState<number | null>(null);
  const [isAddPickerOpen, setAddPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerMuscle, setPickerMuscle] = useState('all');

  const isThisSessionActive =
    (session.status === 'ACTIVE' || session.status === 'RESTING') &&
    session.routineId === routineId;

  const blocks = isThisSessionActive ? session.blocks : routine?.blocks || [];
  const activeSlideIndex = selectedBlockIdx;

  useEffect(() => {
    setSelectedBlockIdx(null);
    setAddPickerOpen(false);
  }, [routineId]);

  // Progreso dinámico en tiempo real
  const { completedSetsTotal, totalSetsAll, progressPercent } = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const blk of blocks) {
      total += blk.exerciseA.sets.length;
      done += blk.exerciseA.sets.filter((s) => s.completed).length;
      if (blk.isSuperserie && blk.exerciseB) {
        total += blk.exerciseB.sets.length;
        done += blk.exerciseB.sets.filter((s) => s.completed).length;
      }
    }
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    return { completedSetsTotal: done, totalSetsAll: total, progressPercent: pct };
  }, [blocks]);

  const pickerResults = useMemo(() => {
    if (!isAddPickerOpen) return [];
    return searchCatalog(pickerQuery, pickerMuscle, 'all').slice(0, 36);
  }, [isAddPickerOpen, pickerQuery, pickerMuscle, searchCatalog]);

  const handleSelectSlide = (idx: number | null) => {
    audioEngine.play('click');
    if (idx === null) {
      setSelectedBlockIdx(null);
      return;
    }
    if (idx < 0 || idx >= blocks.length) return;
    setSelectedBlockIdx(idx);
    if (isThisSessionActive) {
      setActiveBlockIndex(idx);
    }
  };

  const handleReorderBlocks = (from: number, to: number) => {
    if (!routine || from >= blocks.length || to >= blocks.length) return;
    audioEngine.play('click');
    reorderRoutineBlocks(routine.id, from, to);
    if (isThisSessionActive) {
      reorderSessionBlocks(from, to);
    }
    setSelectedBlockIdx((prev) => (prev === null ? null : to));
  };

  const handleAddExerciseLive = (ex: CatalogExercise) => {
    if (!routine) return;
    addCatalogExerciseToRoutine(routine.id, ex);
    if (isThisSessionActive) {
      addExerciseToActiveSession(ex);
    } else {
      audioEngine.play('setComplete');
    }
    setAddPickerOpen(false);
    setPickerQuery('');
  };

  const handleReplaceTemplate = (blockId: string, side: 'A' | 'B', replacement: CatalogExercise) => {
    if (!routine) return;
    replaceExerciseInRoutine(routine.id, blockId, side, replacement);
  };

  // Construir láminas del Carrusel Acordeón de Ejercicios
  const accordionItems: AccordionItemData[] = useMemo(() => {
    const exSlides: AccordionItemData[] = blocks.map((blk, idx) => {
      const exA = blk.exerciseA;
      const exB = blk.isSuperserie ? blk.exerciseB : null;
      const doneSets =
        exA.sets.filter((s) => s.completed).length +
        (exB ? exB.sets.filter((s) => s.completed).length : 0);
      const totalSets = exA.sets.length + (exB ? exB.sets.length : 0);
      const isAllDone = totalSets > 0 && doneSets === totalSets;
      const idxStr = String(idx + 1).padStart(2, '0');

      const safeExImg =
        exA.image && !exA.image.includes('api.smartworkout.app') ? exA.image : null;
      const resolvedImg = resolveAssetUrl(
        safeExImg ||
          findCatalogExercise(exA.exerciseId, exA.muscleGroup)?.hdImage ||
          findCatalogExercise(exA.name, exA.muscleGroup)?.image ||
          null
      );

      return {
        id: blk.id,
        indexLabel: blk.isSuperserie ? `${idxStr}A/B` : idxStr,
        title: exB ? `${exA.name} + ${exB.name}` : exA.name,
        subtitle: `${exA.muscleGroup} · ${exA.equipment}`,
        image: resolvedImg,
        imageMode: 'exercise',
        badge: `${doneSets}/${totalSets}`,
        isCompleted: isAllDone,
        expandedContent: (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 10 }}>
            {!isThisSessionActive && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10.5,
                  color: '#A1A1AA',
                }}
              >
                <span>Inicia la rutina para registrar tus marcas</span>
                <button
                  type="button"
                  className="btn-pill-finish"
                  style={{ padding: '5px 12px', fontSize: 10 }}
                  onClick={() => routine && startSession(routine)}
                >
                  <IconPlay size={9} />
                  <span>INICIAR</span>
                </button>
              </div>
            )}

            <ExerciseSetLogger
              block={blk}
              blockIndex={idx}
              totalBlocks={blocks.length}
              isSessionActive={isThisSessionActive}
              embedded={true}
              onRequireSessionStart={() => routine && startSession(routine)}
              onPrevBlock={() => handleSelectSlide(Math.max(0, idx - 1))}
              onNextBlock={() => handleSelectSlide(Math.min(blocks.length - 1, idx + 1))}
              onReplaceTemplateExercise={handleReplaceTemplate}
            />
          </div>
        ),
      };
    });

    // Lámina final "+ Añadir ejercicio"
    exSlides.push({
      id: '__add_exercise_slide__',
      indexLabel: '+',
      title: 'Añadir ejercicio',
      subtitle: 'CATÁLOGO',
      isActionSlide: true,
      onActionClick: () => {
        audioEngine.play('click');
        setAddPickerOpen(true);
      },
      expandedContent: null,
    });

    return exSlides;
  }, [blocks, isThisSessionActive, routine]);

  if (!routine) {
    return (
      <div className="editorial-container">
        <button type="button" className="btn-ghost-hairline" onClick={onBack}>
          ← Volver a rutinas
        </button>
        <p style={{ marginTop: 24, color: '#71717A', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          No se encontró la rutina seleccionada.
        </p>
      </div>
    );
  }

  return (
    <div className="editorial-container" style={{ maxWidth: 1440 }}>
      {/* Cabecera Minimalista de Rutina */}
      <div className="section-header-bar" style={{ flexWrap: 'wrap', borderBottom: 'none', paddingBottom: 18 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <button
              type="button"
              onClick={onBack}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                letterSpacing: '0.08em',
                color: '#A1A1AA',
                textTransform: 'uppercase',
              }}
            >
              ← Rutinas
            </button>
            <span style={{ color: '#52525B' }}>/</span>
            <span className="section-kicker" style={{ marginBottom: 0 }}>
              {routine.category}
            </span>
          </div>
          <h1 className="section-title">{routine.title}</h1>
        </div>

        {/* Fila limpia de iconos circulares uniformes (40×40px) + cronómetro sin recuadro */}
        <div className="routine-controls-cluster">
          {/* 1. Anillo circular de progreso (solo cuando está activa) */}
          {isThisSessionActive && (
            <div
              className="routine-progress-ring-wrap"
              aria-label={`${session.totalVolumeKg.toLocaleString('es-ES')} kg, ${completedSetsTotal} de ${totalSetsAll} series`}
            >
              <svg width="40" height="40" viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
                <circle
                  cx="20"
                  cy="20"
                  r="17"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1.75"
                />
                <circle
                  cx="20"
                  cy="20"
                  r="17"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 17}
                  strokeDashoffset={2 * Math.PI * 17 * (1 - progressPercent / 100)}
                  style={{ transition: 'stroke-dashoffset 400ms ease' }}
                />
              </svg>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                style={{ position: 'absolute' }}
              >
                <path d="M6 8v8M18 8v8M6 12h12M3 10v4M21 10v4" strokeLinecap="round" />
              </svg>
              <span className="routine-circle-tooltip">
                {session.totalVolumeKg.toLocaleString('es-ES')} KG · {completedSetsTotal}/{totalSetsAll}
              </span>
            </div>
          )}

          {/* 2. Botón circular Play / Pausa + Cronómetro limpio sin bordes */}
          {!isThisSessionActive ? (
            <button
              type="button"
              className="routine-circle-btn"
              aria-label="Iniciar rutina"
              onClick={() => startSession(routine)}
            >
              <IconPlay size={14} />
              <span className="routine-circle-tooltip">Iniciar rutina</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="routine-circle-btn"
                aria-label={session.isPaused ? 'Reanudar rutina' : 'Pausar rutina'}
                onClick={toggleSessionPause}
              >
                {session.isPaused ? <IconPlay size={14} /> : <IconPause size={14} />}
                <span className="routine-circle-tooltip">
                  {session.isPaused ? 'Reanudar' : 'Pausar'}
                </span>
              </button>
              <span className={`routine-clock-bare ${session.isPaused ? 'paused' : ''}`}>
                {formatClock(session.elapsedSec)}
              </span>
            </>
          )}

          {/* 3. Botón circular blanco sólido Finalizar (Stop) */}
          {isThisSessionActive && (
            <button
              type="button"
              className="routine-circle-btn solid"
              aria-label="Finalizar rutina"
              onClick={() => finishSession()}
            >
              <IconSquare size={12} />
              <span className="routine-circle-tooltip">Finalizar rutina</span>
            </button>
          )}

          {/* 4. Botón circular Añadir ejercicio (+) */}
          <button
            type="button"
            className="routine-circle-btn"
            aria-label="Añadir ejercicio"
            onClick={() => {
              audioEngine.play('click');
              setAddPickerOpen(true);
            }}
          >
            <IconPlus size={17} />
            <span className="routine-circle-tooltip">Añadir ejercicio</span>
          </button>

          {/* 5. Botón circular Editar rutina (Lápiz) */}
          <button
            type="button"
            className="routine-circle-btn"
            aria-label="Editar rutina"
            onClick={() => {
              audioEngine.play('click');
              onEditRoutine(routine);
            }}
          >
            <IconPencil size={15} />
            <span className="routine-circle-tooltip">Editar rutina</span>
          </button>
        </div>
      </div>

      {/* Línea Superior de Progreso Dinámico (h-[2px] w-full, reactiva en tiempo real) */}
      <div
        className="routine-progress-track"
        style={{ marginBottom: 18 }}
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="routine-progress-fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Dock de Descanso Activo si estamos en RESTING */}
      {isThisSessionActive && session.status === 'RESTING' && session.rest && (
        <div className="rest-timer-dock" style={{ marginBottom: 16 }}>
          <div>
            <span className="section-kicker" style={{ marginBottom: 2 }}>
              DESCANSO ACTIVO • {session.rest.exerciseName.toUpperCase()}
            </span>
            <div className="rest-timer-value">
              {formatClock(session.rest.remainingSec)}
              {session.rest.paused && (
                <span style={{ fontSize: 11, marginLeft: 10, color: '#A1A1AA', letterSpacing: '0.1em' }}>
                  PAUSADO
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn-ghost-hairline" onClick={() => adjustRestTimer(-15)}>
              −15s
            </button>
            <button type="button" className="btn-ghost-hairline" onClick={toggleRestPause}>
              {session.rest.paused ? 'Reanudar' : 'Pausar'}
            </button>
            <button type="button" className="btn-ghost-hairline" onClick={() => adjustRestTimer(15)}>
              +15s
            </button>
            <button
              type="button"
              className="btn-ghost-hairline"
              style={{ borderColor: '#FFFFFF' }}
              onClick={skipRestTimer}
            >
              Omitir
            </button>
          </div>
        </div>
      )}

      {/* Carrusel Acordeón Expansivo de Ejercicios (Formulario de Series Embebido al Abrir) */}
      <AccordionCarousel
        items={accordionItems}
        activeIndex={activeSlideIndex}
        onActiveChange={(_, idx) => handleSelectSlide(idx)}
        onReorder={handleReorderBlocks}
      />

      {/* Selector Flotante del Catálogo para Añadir Ejercicios en Caliente */}
      {isAddPickerOpen && (
        <div
          className="floating-detail-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddPickerOpen(false);
          }}
        >
          <div className="cart-drawer-sheet" style={{ maxWidth: 820 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '20px 26px',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div>
                <span className="section-kicker" style={{ marginBottom: 4 }}>
                  {isThisSessionActive ? 'AÑADIR SIN DETENER EL CRONÓMETRO' : 'AÑADIR A LA RUTINA'}
                </span>
                <h2 style={{ fontSize: 20, fontWeight: 600, color: '#FFFFFF' }}>
                  Seleccionar Ejercicio
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddPickerOpen(false)}
                className="logger-icon-btn"
                aria-label="Cerrar selector"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="floating-detail-scroll" style={{ padding: '18px 26px 26px', gap: 16 }}>
              <input
                type="text"
                className="hairline-input"
                placeholder="Buscar ejercicio en español..."
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                autoFocus
              />

              <div className="filter-pills-row">
                {['all', 'Pecho', 'Espalda', 'Hombros', 'Piernas', 'Glúteos', 'Bíceps', 'Tríceps', 'Abdominales'].map(
                  (m) => (
                    <button
                      key={m}
                      type="button"
                      className={`filter-pill ${pickerMuscle === m ? 'active' : ''}`}
                      onClick={() => setPickerMuscle(m)}
                    >
                      {m === 'all' ? 'Todos' : m}
                    </button>
                  )
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                  gap: 10,
                }}
              >
                {pickerResults.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleAddExerciseLive(ex)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: 10,
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: 10,
                      textAlign: 'left',
                    }}
                  >
                    <div className="exercise-thumb-36" style={{ borderRadius: 6 }}>
                      <ExerciseMedia
                        exerciseId={ex.id}
                        name={ex.name}
                        muscleGroup={ex.muscleGroup}
                        imageUrl={ex.hdImage || ex.image}
                      />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: '#FFFFFF',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {ex.name}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: '#71717A' }}>
                        {ex.muscleGroup} · {ex.equipment}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
