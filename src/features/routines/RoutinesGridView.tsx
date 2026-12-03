import React, { useMemo } from 'react';
import {
  analyzeRoutineFocus,
  flattenRoutineBlocks,
  type Routine,
} from '../../core/types';
import { useRoutines } from '../../store/RoutineContext';
import { useSession } from '../../store/SessionContext';
import {
  AccordionCarousel,
  type AccordionItemData,
} from '../../design-system/primitives/AccordionCarousel';
import { GymRoutineLogo, IconPencil, IconTrash } from '../../design-system/primitives';
import { ExerciseMedia } from '../../design-system/biomechanics/ExerciseMedia';
import { FullBodyAnatomyMap } from '../../design-system/biomechanics/FullBodyAnatomyMap';
import { audioEngine } from '../../core/audio/audioEngine';

interface RoutinesGridViewProps {
  onOpenRoutine: (routineId: string) => void;
  onCreateRoutine: () => void;
  onEditRoutine: (routine: Routine) => void;
}

export const RoutinesGridView: React.FC<RoutinesGridViewProps> = ({
  onOpenRoutine,
  onCreateRoutine,
  onEditRoutine,
}) => {
  const { routines, deleteRoutine, reorderRoutines } = useRoutines();
  const { session } = useSession();

  const accordionItems: AccordionItemData[] = useMemo(() => {
    const routineSlides: AccordionItemData[] = routines.map((routine, idx) => {
      const exercises = flattenRoutineBlocks(routine.blocks);
      const analysis = analyzeRoutineFocus(exercises);

      const totalExercises = exercises.length;
      const totalSets = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
      const isRunningThis =
        (session.status === 'ACTIVE' || session.status === 'RESTING') &&
        session.routineId === routine.id;

      // Caso A (>= 75% específico): render escultórico | Caso B (mixta / Full Body): mapa corporal completo iluminado
      const isSpecific = analysis.mode === 'specific' && Boolean(analysis.specificImage);

      return {
        id: routine.id,
        indexLabel: String(idx + 1).padStart(2, '0'),
        title: routine.title,
        subtitle: isRunningThis ? `${analysis.label} • EN CURSO` : analysis.label,
        image: isSpecific ? analysis.specificImage : null,
        backgroundNode: !isSpecific ? (
          <FullBodyAnatomyMap mode="heatmap" musclesWorked={analysis.musclesMap} />
        ) : undefined,
        imageMode: 'anatomy',
        badge: `${totalExercises} EJ`,
        isCompleted: isRunningThis,
        expandedContent: (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span className="tabular-nums" style={{ fontSize: 11, color: '#A1A1AA', letterSpacing: '0.08em' }}>
                {totalExercises} {totalExercises === 1 ? 'EJERCICIO' : 'EJERCICIOS'} · {totalSets} SERIES
              </span>
              {analysis.musclesOrdered.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {analysis.musclesOrdered.slice(0, 4).map((m) => (
                    <span
                      key={m}
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 9.5,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        padding: '2px 7px',
                        borderRadius: 9999,
                        border: '1px solid rgba(255,255,255,0.14)',
                        color: '#D4D4D8',
                      }}
                    >
                      {m}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Lista desplegada de ejercicios de la rutina (01..N) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              {routine.blocks.length === 0 ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    padding: '28px 12px',
                    textAlign: 'center',
                  }}
                >
                  <GymRoutineLogo className="w-10 h-10 gym-logo-watermark" />
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#71717A' }}>
                    Sin ejercicios todavía. Pulsa editar para añadir movimientos.
                  </p>
                </div>
              ) : (
                routine.blocks.map((blk, bIdx) => {
                  const idxStr = String(bIdx + 1).padStart(2, '0');
                  const rows =
                    blk.isSuperserie && blk.exerciseB
                      ? [
                          { tag: `${idxStr}A`, ex: blk.exerciseA },
                          { tag: `${idxStr}B`, ex: blk.exerciseB },
                        ]
                      : [{ tag: idxStr, ex: blk.exerciseA }];

                  return (
                    <div
                      key={blk.id}
                      style={{
                        background: 'rgba(255, 255, 255, 0.035)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 10,
                        padding: '9px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      {rows.map(({ tag, ex }) => (
                        <div
                          key={ex.uid}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                            <span
                              className="tabular-nums"
                              style={{ fontSize: 11, color: '#71717A', width: 24, flexShrink: 0 }}
                            >
                              {tag}
                            </span>
                            <div className="exercise-thumb-36" style={{ width: 34, height: 34, minWidth: 34, borderRadius: 6 }}>
                              <ExerciseMedia
                                exerciseId={ex.exerciseId}
                                name={ex.name}
                                muscleGroup={ex.muscleGroup}
                                imageUrl={ex.image}
                              />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: 13,
                                  fontWeight: 600,
                                  color: '#F4F4F5',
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
                          </div>

                          <span
                            className="tabular-nums"
                            style={{ fontSize: 11, color: '#D4D4D8', whiteSpace: 'nowrap', flexShrink: 0 }}
                          >
                            {ex.sets.length}×{ex.sets[0]?.reps ?? 10}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })
              )}
            </div>

            {/* Controles minimalistas en la base: Abrir Rutina / Entrenar → + Editar + Eliminar */}
            <div
              style={{
                marginTop: 'auto',
                paddingTop: 14,
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <button
                type="button"
                className="btn-pill-finish"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  audioEngine.play('click');
                  onOpenRoutine(routine.id);
                }}
              >
                <span>{isRunningThis ? 'Continuar Entrenamiento →' : 'Abrir Rutina / Entrenar →'}</span>
              </button>

              <div className="routine-bar-icon-actions">
                <button
                  type="button"
                  className="routine-bar-action-icon"
                  title="Editar rutina"
                  aria-label={`Editar ${routine.title}`}
                  onClick={() => {
                    audioEngine.play('click');
                    onEditRoutine(routine);
                  }}
                >
                  <IconPencil size={15} />
                </button>

                {routines.length > 1 && (
                  <button
                    type="button"
                    className="routine-bar-action-icon"
                    title="Eliminar rutina"
                    aria-label={`Eliminar ${routine.title}`}
                    onClick={() => {
                      if (window.confirm(`¿Eliminar "${routine.title}"?`)) {
                        deleteRoutine(routine.id);
                      }
                    }}
                  >
                    <IconTrash size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ),
      };
    });

    routineSlides.push({
      id: '__add_new_routine__',
      indexLabel: '+',
      title: 'Nueva Rutina',
      subtitle: 'CREAR',
      isActionSlide: true,
      onActionClick: () => {
        audioEngine.play('click');
        onCreateRoutine();
      },
      expandedContent: null,
    });

    return routineSlides;
  }, [routines, session, onOpenRoutine, onEditRoutine, deleteRoutine, onCreateRoutine]);

  return (
    <div className="editorial-container" style={{ maxWidth: 1440 }}>
      <div className="section-header-bar" style={{ marginBottom: 18 }}>
        <div>
          <span className="section-kicker">
            PROGRAMAS DE ENTRENAMIENTO • {routines.length}{' '}
            {routines.length === 1 ? 'RUTINA' : 'RUTINAS'}
          </span>
          <h1 className="section-title">Mis Rutinas</h1>
        </div>
      </div>

      <AccordionCarousel
        items={accordionItems}
        onReorder={(from, to) => {
          if (from < routines.length && to < routines.length) {
            reorderRoutines(from, to);
          }
        }}
      />
    </div>
  );
};
