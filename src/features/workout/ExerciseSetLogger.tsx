import React, { useState, useMemo } from 'react';
import type { CatalogExercise, RoutineExercise, SuperserieBlock } from '../../core/types';
import { useRoutines } from '../../store/RoutineContext';
import { useSession } from '../../store/SessionContext';
import { ExerciseMedia } from '../../design-system/biomechanics/ExerciseMedia';
import {
  IconCheck,
  IconHistory,
  IconMoreHorizontal,
  IconSwap,
} from '../../design-system/primitives';

interface SingleExercisePanelProps {
  blockId: string;
  side: 'A' | 'B';
  codeLabel: string;
  exercise: RoutineExercise;
  isSessionActive: boolean;
  embedded?: boolean;
  onRequireSessionStart: () => void;
  onReplaceInTemplate?: (replacement: CatalogExercise) => void;
}

const SingleExercisePanel: React.FC<SingleExercisePanelProps> = ({
  blockId,
  side,
  codeLabel,
  exercise,
  isSessionActive,
  embedded = false,
  onRequireSessionStart,
  onReplaceInTemplate,
}) => {
  const { catalog } = useRoutines();
  const {
    updateSetField,
    toggleSetComplete,
    addSetToExercise,
    removeLastSetFromExercise,
    updateExerciseRestTime,
    updateExerciseNotes,
    replaceSessionExercise,
    getExerciseHistory,
  } = useSession();

  const [drawer, setDrawer] = useState<'none' | 'swap' | 'history' | 'options'>('none');
  const [swapQuery, setSwapQuery] = useState('');
  const [validationHint, setValidationHint] = useState<string | null>(null);

  const alternatives = useMemo(() => {
    const group = exercise.muscleGroup.toLowerCase();
    const q = swapQuery.trim().toLowerCase();
    return catalog
      .filter((item) => {
        if (item.id === exercise.exerciseId) return false;
        const sameGroup =
          item.muscleGroup.toLowerCase() === group ||
          item.muscles.some((m) => m.toLowerCase() === group);
        const matchQ = !q || item.name.toLowerCase().includes(q) || item.equipment.toLowerCase().includes(q);
        return sameGroup && matchQ;
      })
      .slice(0, 8);
  }, [catalog, exercise.exerciseId, exercise.muscleGroup, swapQuery]);

  // Historial real de sesiones guardadas (exclusivamente para placeholders sugeridos y vista de historial)
  const historyEntries = useMemo(
    () => getExerciseHistory(exercise.exerciseId, exercise.name).slice(0, 5),
    [exercise.exerciseId, exercise.name, getExerciseHistory]
  );

  const lastSessionSets = historyEntries[0]?.sets || [];

  const toggleDrawer = (next: 'swap' | 'history' | 'options') => {
    setDrawer((prev) => (prev === next ? 'none' : next));
  };

  const handleNumericChange = (
    setId: string,
    field: 'weight' | 'reps' | 'rpe',
    rawValue: string
  ) => {
    if (!isSessionActive) {
      onRequireSessionStart();
      return;
    }
    setValidationHint(null);
    if (rawValue.trim() === '') {
      updateSetField(blockId, side, setId, field, null);
      return;
    }
    const parsed = field === 'reps' ? parseInt(rawValue, 10) : parseFloat(rawValue);
    if (Number.isNaN(parsed)) return;
    const clamped = field === 'rpe' ? Math.min(10, Math.max(1, parsed)) : Math.max(0, parsed);
    updateSetField(blockId, side, setId, field, clamped);
  };

  return (
    <div>
      {/* Encabezado limpio con miniatura 36×36 y los 3 iconos lineales 1.5px */}
      <div
        className="exercise-logger-header"
        style={embedded ? { padding: '10px 4px 12px', borderBottom: '1px solid rgba(255,255,255,0.08)' } : undefined}
      >
        <div className="exercise-logger-identity">
          <div className="exercise-thumb-52">
            <ExerciseMedia
              exerciseId={exercise.exerciseId}
              name={exercise.name}
              muscleGroup={exercise.muscleGroup}
              imageUrl={exercise.image}
            />
          </div>
          <div className="exercise-logger-title-wrap">
            <div className="exercise-logger-code">
              <span>{codeLabel}</span>
              <span>•</span>
              <span>{exercise.restTime}S DESCANSO</span>
            </div>
            <h3 className="exercise-logger-name">
              {exercise.name}
            </h3>
          </div>
        </div>

        <div className="exercise-logger-actions">
          <button
            type="button"
            className={`logger-icon-btn ${drawer === 'swap' ? 'active' : ''}`}
            title="Reemplazar / Alternar ejercicio"
            onClick={() => toggleDrawer('swap')}
          >
            <IconSwap />
          </button>
          <button
            type="button"
            className={`logger-icon-btn ${drawer === 'history' ? 'active' : ''}`}
            title="Historial del ejercicio"
            onClick={() => toggleDrawer('history')}
          >
            <IconHistory />
          </button>
          <button
            type="button"
            className={`logger-icon-btn ${drawer === 'options' ? 'active' : ''}`}
            title="Opciones (nota, descanso, eliminar serie)"
            onClick={() => toggleDrawer('options')}
          >
            <IconMoreHorizontal />
          </button>
        </div>
      </div>

      {/* Panel Contextual: Reemplazar Ejercicio */}
      {drawer === 'swap' && (
        <div className="logger-inline-drawer">
          <span className="section-kicker" style={{ marginBottom: 8 }}>
            ALTERNATIVAS PARA {exercise.muscleGroup.toUpperCase()}
          </span>
          <input
            type="text"
            className="hairline-input"
            placeholder="Filtrar variante..."
            value={swapQuery}
            onChange={(e) => setSwapQuery(e.target.value)}
            style={{ fontSize: 12, marginBottom: 10, padding: '6px 2px' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {alternatives.map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={() => {
                  if (isSessionActive) {
                    replaceSessionExercise(blockId, side, alt);
                  } else if (onReplaceInTemplate) {
                    onReplaceInTemplate(alt);
                  }
                  setDrawer('none');
                  setSwapQuery('');
                }}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  border: '1px solid rgba(255,255,255,0.06)',
                  background: '#0B0B0B',
                  textAlign: 'left',
                  fontSize: 12,
                  color: '#F4F4F5',
                }}
              >
                <span>{alt.name}</span>
                <span className="tabular-nums" style={{ fontSize: 10, color: '#71717A', textTransform: 'uppercase' }}>
                  {alt.equipment}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Panel Contextual: Historial Real */}
      {drawer === 'history' && (
        <div className="logger-inline-drawer">
          <span className="section-kicker" style={{ marginBottom: 8 }}>
            ÚLTIMAS MARCAS REGISTRADAS
          </span>
          {historyEntries.length === 0 ? (
            <p style={{ fontSize: 12, color: '#71717A', fontFamily: 'var(--font-mono)' }}>
              Sin sesiones previas registradas para este ejercicio.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {historyEntries.map((entry, idx) => (
                <div
                  key={`${entry.date}_${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    background: '#0B0B0B',
                    border: '1px solid rgba(255,255,255,0.06)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                  }}
                >
                  <span style={{ color: '#A1A1AA' }}>{entry.date}</span>
                  <span style={{ color: '#FFFFFF' }}>
                    {entry.sets.map((s) => `${s.weight}kg×${s.reps}`).join('  /  ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Panel Contextual: Opciones */}
      {drawer === 'options' && (
        <div className="logger-inline-drawer" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'end' }}>
            <div className="hairline-field">
              <label className="hairline-label">Nota técnica</label>
              <input
                type="text"
                className="hairline-input"
                placeholder="Ajuste de banco, tempo, sensaciones..."
                value={exercise.notes}
                onChange={(e) => {
                  if (!isSessionActive) return onRequireSessionStart();
                  updateExerciseNotes(blockId, side, e.target.value);
                }}
                style={{ fontSize: 12, padding: '6px 2px' }}
              />
            </div>

            <div className="hairline-field" style={{ width: 100 }}>
              <label className="hairline-label">Descanso (s)</label>
              <input
                type="number"
                step={15}
                min={15}
                max={300}
                className="hairline-input tabular-nums"
                value={exercise.restTime}
                onChange={(e) => {
                  if (!isSessionActive) return onRequireSessionStart();
                  updateExerciseRestTime(blockId, side, Number(e.target.value));
                }}
                style={{ fontSize: 13, padding: '6px 2px' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => {
                if (!isSessionActive) return onRequireSessionStart();
                removeLastSetFromExercise(blockId, side);
              }}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#A1A1AA',
                borderBottom: '1px solid rgba(255,255,255,0.2)',
                paddingBottom: 2,
              }}
            >
              Eliminar última serie
            </button>
          </div>
        </div>
      )}

      {/* Filas de Series: Inputs estrictamente vacíos ("") + sugerido histórico real en placeholder */}
      <div className="set-rows-list">
        {exercise.sets.map((set, setIdx) => {
          // Solo mostrar placeholder si existe historial real previo en WorkoutHistory
          const histSet = lastSessionSets[setIdx] || lastSessionSets[lastSessionSets.length - 1];
          const weightPlaceholder = histSet ? String(histSet.weight) : '';
          const repsPlaceholder = histSet ? String(histSet.reps) : '';
          const rpePlaceholder = histSet && histSet.rpe ? String(histSet.rpe) : '';

          // En modo vista previa (sin iniciar sesión) también se muestran vacíos (nunca pre-rellenados con 0 ni valores inventados)
          const weightVal = isSessionActive && set.weight !== null ? String(set.weight) : '';
          const repsVal = isSessionActive && set.reps !== null ? String(set.reps) : '';
          const rpeVal = isSessionActive && set.rpe !== null ? String(set.rpe) : '';

          return (
            <div
              key={set.id}
              className={`set-row ${set.completed ? 'completed' : ''}`}
              style={embedded ? { padding: '10px 6px' } : undefined}
            >
              <div className="set-row-badge-zone">
                <span className="set-number-pill">{set.setNumber}</span>
                {set.isPR && <span className="pr-badge">PR</span>}
              </div>

              {/* Columna KG */}
              <div className="set-metric-cell">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  aria-label={`Peso serie ${set.setNumber}`}
                  className="set-metric-input"
                  value={weightVal}
                  placeholder={weightPlaceholder}
                  onChange={(e) => handleNumericChange(set.id, 'weight', e.target.value)}
                />
                <span className="set-metric-unit">{set.unit.toUpperCase()}</span>
              </div>

              {/* Columna REP */}
              <div className="set-metric-cell">
                <input
                  type="number"
                  step="1"
                  min="0"
                  aria-label={`Repeticiones serie ${set.setNumber}`}
                  className="set-metric-input"
                  value={repsVal}
                  placeholder={repsPlaceholder}
                  onChange={(e) => handleNumericChange(set.id, 'reps', e.target.value)}
                />
                <span className="set-metric-unit">REP</span>
              </div>

              {/* Columna RPE */}
              <div className="set-metric-cell">
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="10"
                  aria-label={`RPE serie ${set.setNumber}`}
                  className="set-metric-input rpe-value"
                  value={rpeVal}
                  placeholder={rpePlaceholder}
                  onChange={(e) => handleNumericChange(set.id, 'rpe', e.target.value)}
                />
                <span className="set-metric-unit">RPE</span>
              </div>

              {/* Botón circular ✓ */}
              <div className="set-check-zone">
                <button
                  type="button"
                  aria-label={`Confirmar serie ${set.setNumber}`}
                  className={`set-check-btn ${set.completed ? 'completed' : ''}`}
                  onClick={() => {
                    if (!isSessionActive) return onRequireSessionStart();
                    const ok = toggleSetComplete(blockId, side, set.id);
                    if (!ok) {
                      setValidationHint('Ingresa peso o repeticiones antes de confirmar la serie.');
                    } else {
                      setValidationHint(null);
                    }
                  }}
                >
                  <IconCheck size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {validationHint && (
        <div
          style={{
            padding: '8px 10px',
            fontFamily: 'var(--font-mono)',
            fontSize: 10.5,
            color: '#D4D4D8',
            borderLeft: '2px solid #FFFFFF',
            marginTop: 6,
          }}
        >
          {validationHint}
        </div>
      )}

      {/* Pie del Bloque */}
      <div className="exercise-logger-footer">
        <button
          type="button"
          className="btn-add-set-minimal"
          onClick={() => {
            if (!isSessionActive) return onRequireSessionStart();
            addSetToExercise(blockId, side);
          }}
        >
          + Añadir serie
        </button>
      </div>
    </div>
  );
};

export interface ExerciseSetLoggerProps {
  block: SuperserieBlock;
  blockIndex: number;
  totalBlocks: number;
  isSessionActive: boolean;
  embedded?: boolean;
  onRequireSessionStart: () => void;
  onNextBlock: () => void;
  onPrevBlock: () => void;
  onReplaceTemplateExercise?: (blockId: string, side: 'A' | 'B', replacement: CatalogExercise) => void;
}

export const ExerciseSetLogger: React.FC<ExerciseSetLoggerProps> = ({
  block,
  blockIndex,
  totalBlocks,
  isSessionActive,
  embedded = false,
  onRequireSessionStart,
  onNextBlock,
  onPrevBlock,
  onReplaceTemplateExercise,
}) => {
  const indexStr = String(blockIndex + 1).padStart(2, '0');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div
        className={embedded ? '' : 'exercise-logger-card'}
        style={embedded ? { background: 'transparent' } : undefined}
      >
        <SingleExercisePanel
          blockId={block.id}
          side="A"
          codeLabel={block.isSuperserie ? `${indexStr}A • SUPERSERIE` : `EJERCICIO ${indexStr}`}
          exercise={block.exerciseA}
          isSessionActive={isSessionActive}
          embedded={embedded}
          onRequireSessionStart={onRequireSessionStart}
          onReplaceInTemplate={
            onReplaceTemplateExercise
              ? (rep) => onReplaceTemplateExercise(block.id, 'A', rep)
              : undefined
          }
        />

        {block.isSuperserie && block.exerciseB && (
          <>
            <div className="superserie-divider" style={embedded ? { padding: '6px 4px', background: 'transparent' } : undefined}>
              <span>{indexStr}A</span>
              <span className="superserie-divider-line" />
              <span>SUPERSERIE</span>
              <span className="superserie-divider-line" />
              <span>{indexStr}B</span>
            </div>

            <SingleExercisePanel
              blockId={block.id}
              side="B"
              codeLabel={`${indexStr}B • SUPERSERIE`}
              exercise={block.exerciseB}
              isSessionActive={isSessionActive}
              embedded={embedded}
              onRequireSessionStart={onRequireSessionStart}
              onReplaceInTemplate={
                onReplaceTemplateExercise
                  ? (rep) => onReplaceTemplateExercise(block.id, 'B', rep)
                  : undefined
              }
            />
          </>
        )}
      </div>

      {/* Navegación secuencial hacia la lámina anterior o siguiente del acordeón */}
      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: 10,
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <button
          type="button"
          className="btn-ghost-hairline"
          disabled={blockIndex === 0}
          onClick={onPrevBlock}
          style={{ opacity: blockIndex === 0 ? 0.3 : 1, padding: '7px 12px', fontSize: 10.5 }}
        >
          ← Anterior
        </button>

        <button
          type="button"
          className="btn-ghost-hairline"
          disabled={blockIndex >= totalBlocks - 1}
          onClick={onNextBlock}
          style={{
            opacity: blockIndex >= totalBlocks - 1 ? 0.3 : 1,
            padding: '7px 12px',
            fontSize: 10.5,
            borderColor: blockIndex < totalBlocks - 1 ? 'rgba(255,255,255,0.3)' : undefined,
          }}
        >
          Siguiente ejercicio →
        </button>
      </div>
    </div>
  );
};
