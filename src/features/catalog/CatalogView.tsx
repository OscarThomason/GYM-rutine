import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import type { CatalogExercise } from '../../core/types';
import { useRoutines } from '../../store/RoutineContext';
import { useRoutineCart } from '../../store/RoutineCartContext';
import { ExerciseMedia } from '../../design-system/biomechanics/ExerciseMedia';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { resolveAssetUrl } from '../../core/utils/assets';
import { IconCheck } from '../../design-system/primitives';
import { audioEngine } from '../../core/audio/audioEngine';

const PAGE_SIZE = 24;

const MUSCLE_FILTERS = [
  'Todos',
  'Pecho',
  'Espalda',
  'Hombros',
  'Piernas',
  'Glúteos',
  'Bíceps',
  'Tríceps',
  'Antebrazos',
  'Abdominales',
];

const EQUIPMENT_FILTERS = [
  'Todos',
  'Barra',
  'Mancuernas',
  'Polea',
  'Máquina',
  'Peso corporal',
  'Barra de dominadas',
  'Pesa rusa',
  'Banda elástica',
];

interface ExerciseCardProps {
  exercise: CatalogExercise;
  index: number;
  countInCart: number;
  justAdded: boolean;
  pickerMode: boolean;
  onSelect: (ex: CatalogExercise) => void;
  onAddToCart: (ex: CatalogExercise) => void;
}

const ExerciseCard: React.FC<ExerciseCardProps> = React.memo(
  ({ exercise, index, countInCart, justAdded, pickerMode, onSelect, onAddToCart }) => {
    const numStr = String(index + 1).padStart(2, '0');
    const musclesLabel = exercise.muscles?.length
      ? exercise.muscles.join(' • ')
      : exercise.muscleGroup;

    return (
      <div
        className="catalog-card-strict"
        onClick={() => onSelect(exercise)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(exercise);
          }
        }}
      >
        <div className="catalog-card-media-layer">
          <ExerciseMedia
            exerciseId={exercise.id}
            name={exercise.name}
            muscleGroup={exercise.muscleGroup}
            imageUrl={resolveAssetUrl(exercise.hdImage || exercise.image || exercise.stills?.[0] || '')}
          />
        </div>
        <div className="catalog-card-gradient" />

        <div className="catalog-card-top">
          <span className="catalog-card-num">{numStr}</span>

          <div className="catalog-card-top-right">
            <span className="catalog-card-equip">{exercise.equipment}</span>
            {!pickerMode && (
              <button
                type="button"
                className={`btn-cart-plus ${justAdded || countInCart > 0 ? 'in-cart' : ''}`}
                aria-label={`Añadir ${exercise.name} a la bandeja`}
                title="Añadir a la bandeja de rutina"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(exercise);
                }}
              >
                {justAdded ? <IconCheck size={14} /> : '+'}
                {countInCart > 0 && !justAdded && (
                  <span className="btn-cart-plus-badge">{countInCart}</span>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="catalog-card-bottom">
          <h4 className="catalog-card-name">{exercise.name}</h4>
          <span className="catalog-card-muscle">{musclesLabel}</span>
        </div>
      </div>
    );
  }
);

ExerciseCard.displayName = 'ExerciseCard';

export interface CatalogViewProps {
  pickerMode?: boolean;
  pickerTitle?: string;
  onPickExercise?: (ex: CatalogExercise) => void;
  onCancelPicker?: () => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  pickerMode = false,
  pickerTitle,
  onPickExercise,
  onCancelPicker,
}) => {
  const { routines, searchCatalog } = useRoutines();
  const { addExercise, getExerciseCountInCart } = useRoutineCart();

  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('Todos');
  const [equipment, setEquipment] = useState('Todos');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedEx, setSelectedEx] = useState<CatalogExercise | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const filtered = useMemo(
    () =>
      searchCatalog(
        query,
        muscle === 'Todos' ? 'all' : muscle,
        equipment === 'Todos' ? 'all' : equipment
      ),
    [searchCatalog, query, muscle, equipment]
  );

  // Reiniciar paginación al cambiar filtros
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, muscle, equipment]);

  // Carga incremental natural con el scroll de la ventana (sin scroll enjaulado)
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(filtered.length, prev + PAGE_SIZE));
        }
      },
      { rootMargin: '260px 0px', threshold: 0.01 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [filtered.length]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const handleAddToCart = useCallback(
    (ex: CatalogExercise) => {
      addExercise(ex);
      setJustAddedId(ex.id);
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = window.setTimeout(() => {
        setJustAddedId((curr) => (curr === ex.id ? null : curr));
      }, 900);
    },
    [addExercise]
  );

  const handleSelectCard = useCallback(
    (ex: CatalogExercise) => {
      audioEngine.play('click');
      if (pickerMode && onPickExercise) {
        onPickExercise(ex);
        return;
      }
      setSelectedEx(ex);
    },
    [pickerMode, onPickExercise]
  );

  // Detectar en qué rutinas del usuario ya se usa el ejercicio abierto en detalle
  const routinesUsingSelected = useMemo(() => {
    if (!selectedEx) return [];
    const targetName = selectedEx.name.trim().toLowerCase();
    return routines
      .filter((r) =>
        r.blocks.some((blk) => {
          const a = blk.exerciseA;
          const b = blk.exerciseB;
          const matchA =
            a.exerciseId === selectedEx.id || a.name.trim().toLowerCase() === targetName;
          const matchB =
            b && (b.exerciseId === selectedEx.id || b.name.trim().toLowerCase() === targetName);
          return matchA || Boolean(matchB);
        })
      )
      .map((r) => r.title);
  }, [selectedEx, routines]);

  const visibleExercises = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const selectedCountInCart = selectedEx ? getExerciseCountInCart(selectedEx.id) : 0;

  return (
    <div className="catalog-fullpage">
      {/* Encabezado limpio a ancho completo sin caja modal */}
      <div className="section-header-bar">
        <div>
          <span className="section-kicker">
            BIBLIOTECA SMARTWORKOUT • {filtered.length.toLocaleString('es-ES')} EJERCICIOS
          </span>
          <h1 className="section-title">{pickerTitle || 'Catálogo'}</h1>
        </div>
        {pickerMode && onCancelPicker && (
          <button type="button" className="btn-ghost-hairline" onClick={onCancelPicker}>
            Volver al constructor
          </button>
        )}
      </div>

      {/* Búsqueda y filtros minimalistas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
        <input
          type="text"
          className="hairline-input"
          placeholder="Buscar por ejercicio, músculo o equipamiento (ej. press inclinado, remo, sentadilla)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="filter-pills-row">
          {MUSCLE_FILTERS.map((m) => (
            <button
              key={m}
              type="button"
              className={`filter-pill ${muscle === m ? 'active' : ''}`}
              onClick={() => {
                audioEngine.play('click');
                setMuscle(m);
              }}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="filter-pills-row" style={{ paddingTop: 2 }}>
          {EQUIPMENT_FILTERS.map((eq) => (
            <button
              key={eq}
              type="button"
              className={`filter-pill ${equipment === eq ? 'active' : ''}`}
              onClick={() => {
                audioEngine.play('click');
                setEquipment(eq);
              }}
            >
              {eq}
            </button>
          ))}
        </div>
      </div>

      {/* Cuadrícula Rígida Paginada 24 en 24 a ancho completo */}
      {visibleExercises.length === 0 ? (
        <div
          style={{
            padding: '72px 20px',
            textAlign: 'center',
            color: '#71717A',
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
          }}
        >
          Sin coincidencias para los filtros seleccionados.
        </div>
      ) : (
        <div className="catalog-grid-strict">
          {visibleExercises.map((ex, idx) => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              index={idx}
              countInCart={getExerciseCountInCart(ex.id)}
              justAdded={justAddedId === ex.id}
              pickerMode={pickerMode}
              onSelect={handleSelectCard}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      )}

      {/* Paginación incremental natural */}
      {visibleCount < filtered.length && (
        <div
          ref={sentinelRef}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            paddingTop: 36,
          }}
        >
          <span className="tabular-nums" style={{ fontSize: 11, color: '#71717A', letterSpacing: '0.08em' }}>
            MOSTRANDO {visibleCount} DE {filtered.length.toLocaleString('es-ES')}
          </span>
          <button
            type="button"
            className="btn-ghost-hairline"
            onClick={() => {
              audioEngine.play('click');
              setVisibleCount((prev) => Math.min(filtered.length, prev + PAGE_SIZE));
            }}
          >
            Cargar más ejercicios (+{Math.min(PAGE_SIZE, filtered.length - visibleCount)})
          </button>
        </div>
      )}

      {/* Lámina Flotante Orgánica de Detalle (Sin recuadros cuadrados, sin <select>, sin vista vectorial) */}
      {/* Modal Editorial de Detalle del Ejercicio (2 Columnas: Visual + Mapa Muscular / Guía Ejecutiva) */}
      <ExerciseDetailModal
        exercise={selectedEx}
        routinesUsing={routinesUsingSelected}
        countInCart={selectedCountInCart}
        justAdded={Boolean(selectedEx && justAddedId === selectedEx.id)}
        onAddToCart={handleAddToCart}
        onClose={() => setSelectedEx(null)}
      />
    </div>
  );
};
