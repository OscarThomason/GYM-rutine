import React, { useState, useMemo } from 'react';
import {
  analyzeRoutineFocus,
  flattenRoutineBlocks,
  type CatalogExercise,
  type Routine,
  type SuperserieBlock,
} from '../../core/types';
import { useRoutines } from '../../store/RoutineContext';
import { catalogToRoutineExercise, createDefaultSets, createUid } from '../../core/storage/storage';
import { CatalogView } from '../catalog/CatalogView';
import { ExerciseMedia } from '../../design-system/biomechanics/ExerciseMedia';
import { resolveAssetUrl } from '../../core/utils/assets';
import { FullBodyAnatomyMap } from '../../design-system/biomechanics/FullBodyAnatomyMap';
import { Button3D, HairlineInput, IconGrip } from '../../design-system/primitives';
import { audioEngine } from '../../core/audio/audioEngine';

interface RoutineBuilderViewProps {
  initialRoutine?: Routine | null;
  onSaved: (routineId: string) => void;
  onCancel: () => void;
}

export const RoutineBuilderView: React.FC<RoutineBuilderViewProps> = ({
  initialRoutine = null,
  onSaved,
  onCancel,
}) => {
  const { saveRoutine } = useRoutines();

  const [title, setTitle] = useState(initialRoutine?.title || 'Nueva Rutina');
  const [gymName, setGymName] = useState(initialRoutine?.gymName || 'Estudio Principal');
  const [description, setDescription] = useState(initialRoutine?.description || '');
  const [blocks, setBlocks] = useState<SuperserieBlock[]>(
    initialRoutine ? JSON.parse(JSON.stringify(initialRoutine.blocks)) : []
  );

  const [pickerTarget, setPickerTarget] = useState<
    { mode: 'new' } | { mode: 'superserie'; blockId: string } | null
  >(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  // Detección automática en tiempo real del enfoque muscular y representación anatómica
  const focusAnalysis = useMemo(
    () => analyzeRoutineFocus(flattenRoutineBlocks(blocks)),
    [blocks]
  );

  const handlePickExercise = (ex: CatalogExercise) => {
    audioEngine.play('setComplete');
    const formatted = catalogToRoutineExercise(ex);

    if (pickerTarget?.mode === 'superserie') {
      setBlocks((prev) =>
        prev.map((blk) =>
          blk.id === pickerTarget.blockId
            ? {
                ...blk,
                isSuperserie: true,
                exerciseB: {
                  ...formatted,
                  sets: createDefaultSets(blk.exerciseA.sets.length, 20, 12, 8),
                },
              }
            : blk
        )
      );
    } else {
      setBlocks((prev) => [
        ...prev,
        {
          id: createUid('blk'),
          isSuperserie: false,
          exerciseA: formatted,
          exerciseB: null,
        },
      ]);
    }
    setPickerTarget(null);
  };

  const handleRemoveBlock = (blockId: string) => {
    audioEngine.play('click');
    setBlocks((prev) => prev.filter((b) => b.id !== blockId));
  };

  const handleUnlinkSuperserie = (blockId: string) => {
    audioEngine.play('click');
    setBlocks((prev) =>
      prev.map((blk) =>
        blk.id === blockId ? { ...blk, isSuperserie: false, exerciseB: null } : blk
      )
    );
  };

  const handleChangeSetsCount = (blockId: string, delta: number) => {
    audioEngine.play('click');
    setBlocks((prev) =>
      prev.map((blk) => {
        if (blk.id !== blockId) return blk;
        const nextCount = Math.max(1, Math.min(10, blk.exerciseA.sets.length + delta));
        const resize = (sets: typeof blk.exerciseA.sets) => {
          if (nextCount === sets.length) return sets;
          if (nextCount < sets.length) return sets.slice(0, nextCount);
          const last = sets[sets.length - 1];
          return [
            ...sets,
            ...createDefaultSets(
              nextCount - sets.length,
              last?.weight ?? 40,
              last?.reps ?? 10,
              last?.rpe ?? 8
            ).map((s, idx) => ({ ...s, setNumber: sets.length + idx + 1 })),
          ];
        };
        return {
          ...blk,
          exerciseA: { ...blk.exerciseA, sets: resize(blk.exerciseA.sets) },
          exerciseB: blk.exerciseB
            ? { ...blk.exerciseB, sets: resize(blk.exerciseB.sets) }
            : null,
        };
      })
    );
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      return;
    }
    setBlocks((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragIdx(null);
  };

  const handleSave = () => {
    const cleanTitle = title.trim() || 'Rutina sin título';
    const now = new Date().toISOString();
    const routine: Routine = {
      id: initialRoutine?.id || createUid('routine'),
      title: cleanTitle,
      description: description.trim(),
      focusCategory: focusAnalysis.focusCategory,
      category: focusAnalysis.label,
      gymName: gymName.trim() || 'Estudio Principal',
      createdAt: initialRoutine?.createdAt || now,
      updatedAt: now,
      blocks,
    };
    saveRoutine(routine);
    audioEngine.play('setComplete');
    onSaved(routine.id);
  };

  if (pickerTarget) {
    return (
      <CatalogView
        pickerMode={true}
        pickerTitle={
          pickerTarget.mode === 'superserie'
            ? 'Seleccionar ejercicio B para Superserie'
            : 'Añadir ejercicio a la rutina'
        }
        onPickExercise={handlePickExercise}
        onCancelPicker={() => setPickerTarget(null)}
      />
    );
  }

  return (
    <div className="editorial-container">
      <div className="section-header-bar">
        <div>
          <span className="section-kicker">
            {initialRoutine ? 'EDITAR PROGRAMA' : 'CONSTRUCTOR EDITORIAL'}
          </span>
          <h1 className="section-title">{initialRoutine ? initialRoutine.title : 'Nueva Rutina'}</h1>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn-ghost-hairline" onClick={onCancel}>
            Cancelar
          </button>
          <Button3D size="sm" onClick={handleSave}>
            Guardar Rutina
          </Button3D>
        </div>
      </div>

      {/* Encabezado limpio sin cajas */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 20,
          marginBottom: 24,
        }}
      >
        <HairlineInput
          id="builder-title"
          label="Nombre de la Rutina"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. Upper Body • Fuerza"
        />
        <HairlineInput
          id="builder-gym"
          label="Ubicación"
          value={gymName}
          onChange={(e) => setGymName(e.target.value)}
          placeholder="Estudio Principal"
        />
        <HairlineInput
          id="builder-desc"
          label="Enfoque / Nota"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Objetivo de la sesión..."
        />
      </div>

      {/* Vista Previa Automática en Tiempo Real (sin selector manual) */}
      <div className="auto-focus-preview-card" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0, flex: 1 }}>
          <span className="section-kicker" style={{ marginBottom: 0 }}>
            ENFOQUE DETECTADO AUTOMÁTICAMENTE
          </span>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.15rem, 1.6vw, 1.5rem)',
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: '#FFFFFF',
            }}
          >
            {focusAnalysis.label}
          </div>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#71717A', lineHeight: 1.5 }}>
            {focusAnalysis.mode === 'empty'
              ? 'Añade ejercicios del catálogo para calcular el mapa muscular y la categoría automáticamente.'
              : focusAnalysis.mode === 'specific'
              ? 'Composición enfocada en un bloque anatómico principal.'
              : 'Rutina mixta / híbrida: el mapa corporal completo ilumina exactamente los músculos seleccionados.'}
          </p>

          {focusAnalysis.musclesOrdered.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {focusAnalysis.musclesOrdered.map((m) => (
                <span
                  key={m}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    padding: '3px 9px',
                    borderRadius: 9999,
                    border: '1px solid rgba(255,255,255,0.2)',
                    color: '#F4F4F5',
                  }}
                >
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Vista anatómica en vivo: render específico o mapa completo con iluminación SVG */}
        <div className="auto-focus-preview-visual">
          {focusAnalysis.mode === 'specific' && focusAnalysis.specificImage ? (
            <img
              src={resolveAssetUrl(focusAnalysis.specificImage)}
              alt={focusAnalysis.label}
              className="specific-focus-img"
            />
          ) : (
            <FullBodyAnatomyMap mode="heatmap" musclesWorked={focusAnalysis.musclesMap} />
          )}
        </div>
      </div>

      {/* Bloques tipo collage editable */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <span className="section-kicker" style={{ marginBottom: 0 }}>
          BLOQUES DE EJERCICIOS ({blocks.length}) • ARRASTRA PARA REORDENAR
        </span>
        <button
          type="button"
          className="btn-ghost-hairline"
          onClick={() => setPickerTarget({ mode: 'new' })}
        >
          + Añadir del catálogo
        </button>
      </div>

      <div className="catalog-grid-strict">
        {blocks.map((blk, idx) => (
          <div
            key={blk.id}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(idx)}
            onDragEnd={() => setDragIdx(null)}
            style={{
              background: '#0B0B0B',
              border: 'var(--border-hairline)',
              borderRadius: 10,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
              minHeight: 240,
              opacity: dragIdx === idx ? 0.45 : 1,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#A1A1AA' }}>
                <IconGrip />
                <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 600 }}>
                  {String(idx + 1).padStart(2, '0')}
                  {blk.isSuperserie ? ' • SUPERSERIE' : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveBlock(blk.id)}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#71717A' }}
              >
                QUITAR
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div className="exercise-thumb-36">
                <ExerciseMedia
                  exerciseId={blk.exerciseA.exerciseId}
                  name={blk.exerciseA.name}
                  muscleGroup={blk.exerciseA.muscleGroup}
                  imageUrl={blk.exerciseA.image}
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF' }}>
                  {blk.exerciseA.name}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#71717A' }}>
                  {blk.exerciseA.muscleGroup} • {blk.exerciseA.equipment}
                </div>
              </div>
            </div>

            {blk.isSuperserie && blk.exerciseB && (
              <div
                style={{
                  borderTop: 'var(--border-subtle)',
                  paddingTop: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#A1A1AA' }}>
                    {String(idx + 1).padStart(2, '0')}B
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#F4F4F5' }}>
                    {blk.exerciseB.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnlinkSuperserie(blk.id)}
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#71717A' }}
                >
                  DESVINCULAR
                </button>
              </div>
            )}

            <div
              style={{
                borderTop: 'var(--border-subtle)',
                paddingTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => handleChangeSetsCount(blk.id, -1)}
                  style={{
                    width: 24,
                    height: 24,
                    border: 'var(--border-hairline)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                  }}
                >
                  −
                </button>
                <span className="tabular-nums" style={{ fontSize: 11, color: '#F4F4F5' }}>
                  {blk.exerciseA.sets.length} SERIES
                </span>
                <button
                  type="button"
                  onClick={() => handleChangeSetsCount(blk.id, 1)}
                  style={{
                    width: 24,
                    height: 24,
                    border: 'var(--border-hairline)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                  }}
                >
                  +
                </button>
              </div>

              {!blk.isSuperserie && (
                <button
                  type="button"
                  onClick={() => setPickerTarget({ mode: 'superserie', blockId: blk.id })}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 9,
                    letterSpacing: '0.06em',
                    color: '#A1A1AA',
                    border: '1px dashed rgba(255,255,255,0.18)',
                    padding: '4px 8px',
                  }}
                >
                  + SUPERSERIE
                </button>
              )}
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setPickerTarget({ mode: 'new' })}
          style={{
            minHeight: 240,
            border: '1px dashed rgba(255,255,255,0.16)',
            borderRadius: 10,
            background: '#080808',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            color: '#71717A',
          }}
        >
          <span style={{ fontSize: 26, fontWeight: 300 }}>+</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.1em' }}>
            AÑADIR DEL CATÁLOGO
          </span>
        </button>
      </div>
    </div>
  );
};
