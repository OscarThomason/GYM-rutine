import React, { useState, useEffect, useMemo } from 'react';
import { analyzeRoutineFocus } from '../../core/types';
import type { CartExerciseConfig } from '../../store/RoutineCartContext';
import { useRoutineCart } from '../../store/RoutineCartContext';
import { useRoutines } from '../../store/RoutineContext';
import { ExerciseMedia } from '../../design-system/biomechanics/ExerciseMedia';
import { resolveAssetUrl } from '../../core/utils/assets';
import { FullBodyAnatomyMap } from '../../design-system/biomechanics/FullBodyAnatomyMap';
import { Button3D, HairlineInput, IconGrip, IconListChecks } from '../../design-system/primitives';

interface RoutineCartDockProps {
  onRoutineSaved: (routineId: string) => void;
}

interface ExerciseMiniConfigRowProps {
  labelPrefix?: string;
  cfg: CartExerciseConfig;
  onChange: (
    patch: Partial<Pick<CartExerciseConfig, 'setsCount' | 'targetReps' | 'targetWeight' | 'restTime'>>
  ) => void;
}

const ExerciseMiniConfigRow: React.FC<ExerciseMiniConfigRowProps> = ({
  labelPrefix,
  cfg,
  onChange,
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div className="exercise-thumb-36" style={{ borderRadius: 8 }}>
        <ExerciseMedia
          name={cfg.exercise.name}
          muscleGroup={cfg.exercise.muscleGroup}
          imageUrl={cfg.exercise.hdImage || cfg.exercise.image}
        />
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF' }}>
          {labelPrefix && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#A1A1AA', marginRight: 6 }}>
              {labelPrefix}
            </span>
          )}
          {cfg.exercise.name}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#71717A' }}>
          {cfg.exercise.muscleGroup} • {cfg.exercise.equipment}
        </div>
      </div>
    </div>

    <div className="cart-mini-metric-grid">
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="hairline-label" style={{ textAlign: 'center', fontSize: 9 }}>Series</span>
        <input
          type="number"
          min={1}
          max={12}
          className="cart-mini-input"
          value={cfg.setsCount}
          onChange={(e) => onChange({ setsCount: Math.max(1, parseInt(e.target.value, 10) || 1) })}
        />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="hairline-label" style={{ textAlign: 'center', fontSize: 9 }}>Reps</span>
        <input
          type="number"
          min={1}
          max={100}
          className="cart-mini-input"
          value={cfg.targetReps}
          onChange={(e) => onChange({ targetReps: Math.max(1, parseInt(e.target.value, 10) || 1) })}
        />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="hairline-label" style={{ textAlign: 'center', fontSize: 9 }}>Peso (kg)</span>
        <input
          type="number"
          step={0.5}
          min={0}
          className="cart-mini-input"
          value={cfg.targetWeight}
          onChange={(e) => onChange({ targetWeight: Math.max(0, parseFloat(e.target.value) || 0) })}
        />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="hairline-label" style={{ textAlign: 'center', fontSize: 9 }}>Desc (s)</span>
        <input
          type="number"
          step={15}
          min={15}
          max={300}
          className="cart-mini-input"
          value={cfg.restTime}
          onChange={(e) => onChange({ restTime: Math.max(15, parseInt(e.target.value, 10) || 60) })}
        />
      </label>
    </div>
  </div>
);

export const RoutineCartDock: React.FC<RoutineCartDockProps> = ({ onRoutineSaved }) => {
  const { routines } = useRoutines();
  const {
    blocks,
    totalExercisesCount,
    isDrawerOpen,
    setDrawerOpen,
    removeBlock,
    moveBlock,
    linkWithNextAsSuperserie,
    unlinkSuperserie,
    updateBlockConfig,
    clearCart,
    saveAsNewRoutine,
    appendToExistingRoutine,
  } = useRoutineCart();

  const [saveMode, setSaveMode] = useState<'new' | 'existing'>('new');
  const [title, setTitle] = useState('Nueva Rutina Personalizada');
  const [gymName, setGymName] = useState('Estudio Principal');
  const [description] = useState('');
  const [selectedExistingId, setSelectedExistingId] = useState<string>('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const cartFocusAnalysis = useMemo(() => {
    const flat = blocks.flatMap((blk) =>
      blk.isSuperserie && blk.exerciseB ? [blk.exerciseA, blk.exerciseB] : [blk.exerciseA]
    );
    return analyzeRoutineFocus(
      flat.map((cfg) => ({
        name: cfg.exercise.name,
        muscleGroup: cfg.exercise.muscleGroup,
        primaryMuscles: cfg.exercise.muscles,
        sets: Array.from({ length: cfg.setsCount }, (_, i) => ({
          id: String(i),
          setNumber: i + 1,
          weight: null,
          reps: null,
          rpe: null,
          unit: 'kg' as const,
          completed: false,
        })),
      }))
    );
  }, [blocks]);

  useEffect(() => {
    if (routines.length > 0 && !selectedExistingId) {
      setSelectedExistingId(routines[0].id);
    }
  }, [routines, selectedExistingId]);

  if (totalExercisesCount === 0) return null;

  const handleConfirmSave = () => {
    const savedId =
      saveMode === 'new'
        ? saveAsNewRoutine({ title, gymName, description })
        : appendToExistingRoutine(selectedExistingId);
    if (savedId) {
      onRoutineSaved(savedId);
    }
  };

  return (
    <>
      {/* 1. Cápsula Flotante Ultra Compacta (Solo Icono de Lista + Badge Numérico) */}
      {!isDrawerOpen && (
        <button
          type="button"
          className="cart-pill-compact"
          onClick={() => setDrawerOpen(true)}
          aria-label={`Configurar rutina con ${totalExercisesCount} ejercicios seleccionados`}
          title="Abrir bandeja de rutina"
        >
          <IconListChecks size={18} />
          <span className="cart-pill-count">{totalExercisesCount}</span>
        </button>
      )}

      {/* 2. Bandeja Flotante de Edición y Guardado */}
      {isDrawerOpen && (
        <div
          className="floating-detail-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="cart-drawer-sheet">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '22px 28px',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div>
                <span className="section-kicker" style={{ marginBottom: 4 }}>
                  BANDEJA DE CONSTRUCCIÓN • {totalExercisesCount}{' '}
                  {totalExercisesCount === 1 ? 'EJERCICIO' : 'EJERCICIOS'}
                </span>
                <h2 style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: '#FFFFFF' }}>
                  Configurar Rutina
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  onClick={clearCart}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#71717A',
                  }}
                >
                  Vaciar
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Cerrar bandeja"
                  className="logger-icon-btn"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="floating-detail-scroll" style={{ padding: '22px 28px 28px' }}>
              {/* Pestañas: Nueva Rutina vs Anexar a Existente */}
              <div className="filter-pills-row">
                <button
                  type="button"
                  className={`filter-pill ${saveMode === 'new' ? 'active' : ''}`}
                  onClick={() => setSaveMode('new')}
                >
                  Crear nueva rutina
                </button>
                {routines.length > 0 && (
                  <button
                    type="button"
                    className={`filter-pill ${saveMode === 'existing' ? 'active' : ''}`}
                    onClick={() => setSaveMode('existing')}
                  >
                    Anexar a rutina existente
                  </button>
                )}
              </div>

              {saveMode === 'new' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: 16,
                    }}
                  >
                    <HairlineInput
                      label="Nombre de la rutina"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ej. Torso Fuerza"
                    />
                    <HairlineInput
                      label="Ubicación"
                      value={gymName}
                      onChange={(e) => setGymName(e.target.value)}
                      placeholder="Estudio Principal"
                    />
                  </div>

                  {/* Vista previa automática del enfoque muscular acumulado */}
                  <div className="auto-focus-preview-card" style={{ padding: '14px 18px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                      <span className="section-kicker" style={{ marginBottom: 0 }}>
                        ENFOQUE DETECTADO AUTOMÁTICAMENTE
                      </span>
                      <span style={{ fontSize: 16, fontWeight: 600, color: '#FFFFFF' }}>
                        {cartFocusAnalysis.label}
                      </span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {cartFocusAnalysis.musclesOrdered.map((m) => (
                          <span
                            key={m}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 9.5,
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              padding: '2px 8px',
                              borderRadius: 9999,
                              border: '1px solid rgba(255,255,255,0.18)',
                              color: '#E4E4E7',
                            }}
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="auto-focus-preview-visual" style={{ width: 92, height: 112 }}>
                      {cartFocusAnalysis.mode === 'specific' && cartFocusAnalysis.specificImage ? (
                        <img
                          src={resolveAssetUrl(cartFocusAnalysis.specificImage)}
                          alt={cartFocusAnalysis.label}
                          className="specific-focus-img"
                        />
                      ) : (
                        <FullBodyAnatomyMap mode="heatmap" musclesWorked={cartFocusAnalysis.musclesMap} />
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="hairline-label">Selecciona la rutina destino</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {routines.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedExistingId(r.id)}
                        className={`filter-pill ${selectedExistingId === r.id ? 'active' : ''}`}
                        style={{ padding: '8px 14px' }}
                      >
                        {r.title} ({r.blocks.length})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Lista de ejercicios acumulados con ordenamiento y superseries */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <span className="section-kicker" style={{ marginBottom: 0 }}>
                  ORDEN Y PARÁMETROS (ARRASTRA O USA FLECHAS)
                </span>

                {blocks.map((blk, idx) => {
                  const nextBlk = blocks[idx + 1];
                  const canLinkNext = !blk.isSuperserie && nextBlk && !nextBlk.isSuperserie;
                  const idxStr = String(idx + 1).padStart(2, '0');

                  return (
                    <div
                      key={blk.id}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIdx !== null && dragIdx !== idx) moveBlock(dragIdx, idx);
                        setDragIdx(null);
                      }}
                      onDragEnd={() => setDragIdx(null)}
                      className="cart-block-row"
                      style={{ opacity: dragIdx === idx ? 0.45 : 1 }}
                    >
                      {/* Cabecera de control del bloque */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          paddingBottom: 8,
                          borderBottom: '1px solid rgba(255,255,255,0.06)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A1A1AA' }}>
                          <IconGrip />
                          <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 600 }}>
                            {blk.isSuperserie ? `BLOQUE ${idxStr} • SUPERSERIE` : `BLOQUE ${idxStr}`}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveBlock(idx, idx - 1)}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 11,
                              color: idx === 0 ? '#3F3F46' : '#A1A1AA',
                              padding: '2px 6px',
                            }}
                            title="Subir"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={idx === blocks.length - 1}
                            onClick={() => moveBlock(idx, idx + 1)}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 11,
                              color: idx === blocks.length - 1 ? '#3F3F46' : '#A1A1AA',
                              padding: '2px 6px',
                            }}
                            title="Bajar"
                          >
                            ↓
                          </button>

                          {canLinkNext && (
                            <button
                              type="button"
                              onClick={() => linkWithNextAsSuperserie(idx)}
                              style={{
                                fontFamily: 'var(--font-mono)',
                                fontSize: 9,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                color: '#F4F4F5',
                                border: '1px dashed rgba(255,255,255,0.22)',
                                borderRadius: 4,
                                padding: '3px 8px',
                              }}
                            >
                              + Agrupar superserie
                            </button>
                          )}

                          {blk.isSuperserie && (
                            <button
                              type="button"
                              onClick={() => unlinkSuperserie(blk.id)}
                              style={{
                                fontFamily: 'var(--font-mono)',
                                fontSize: 9,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                color: '#A1A1AA',
                                border: '1px solid rgba(255,255,255,0.14)',
                                borderRadius: 4,
                                padding: '3px 8px',
                              }}
                            >
                              Desvincular
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => removeBlock(blk.id)}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 10,
                              color: '#71717A',
                              padding: '2px 6px',
                            }}
                          >
                            Quitar
                          </button>
                        </div>
                      </div>

                      <ExerciseMiniConfigRow
                        labelPrefix={blk.isSuperserie ? `${idxStr}A` : undefined}
                        cfg={blk.exerciseA}
                        onChange={(patch) => updateBlockConfig(blk.id, 'A', patch)}
                      />

                      {blk.isSuperserie && blk.exerciseB && (
                        <div style={{ paddingTop: 10, borderTop: '1px dashed rgba(255,255,255,0.1)' }}>
                          <ExerciseMiniConfigRow
                            labelPrefix={`${idxStr}B`}
                            cfg={blk.exerciseB}
                            onChange={(patch) => updateBlockConfig(blk.id, 'B', patch)}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  paddingTop: 12,
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <button
                  type="button"
                  className="btn-ghost-hairline"
                  onClick={() => setDrawerOpen(false)}
                >
                  Seguir explorando
                </button>
                <Button3D size="sm" onClick={handleConfirmSave}>
                  {saveMode === 'new' ? 'Guardar Nueva Rutina' : 'Anexar a Rutina'}
                </Button3D>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
