import React, { useState, useMemo } from 'react';
import type { RoutineExercise } from '../../core/types';
import { useAuth } from '../../store/AuthContext';
import { useSession } from '../../store/SessionContext';
import { FullBodyAnatomyMap } from '../../design-system/biomechanics/FullBodyAnatomyMap';
import { GymRoutineLogo, IconBolt } from '../../design-system/primitives';
import { audioEngine } from '../../core/audio/audioEngine';

const WEEKDAYS = ['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'];
const WEEK_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const GOAL_OPTIONS = [3, 4, 5, 6];

function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getMondayOfDate(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const offset = (copy.getDay() + 6) % 7; // Lunes = 0
  copy.setDate(copy.getDate() - offset);
  return copy;
}

function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatMin(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HistoryView: React.FC = () => {
  const { profile, updateProfile } = useAuth();
  const { workoutLogs } = useSession();

  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toLocalIso(today), [today]);

  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(workoutLogs[0]?.date || todayIso);
  const [editingGoal, setEditingGoal] = useState(false);

  const savedGoal = profile?.weeklyGoal ?? null;
  const activeGoal = savedGoal ?? 4;

  const handleSelectGoal = (days: number) => {
    audioEngine.play('setComplete');
    if (profile) {
      updateProfile({ ...profile, weeklyGoal: days });
    }
    setEditingGoal(false);
  };

  // Mapa fecha -> sesiones del día
  const logsByDate = useMemo(() => {
    const map = new Map<string, typeof workoutLogs>();
    for (const log of workoutLogs) {
      const list = map.get(log.date) || [];
      list.push(log);
      map.set(log.date, list);
    }
    return map;
  }, [workoutLogs]);

  // Días únicos entrenados por semana (clave = ISO del lunes)
  const trainedDaysByWeek = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const log of workoutLogs) {
      const monIso = toLocalIso(getMondayOfDate(parseIsoLocal(log.date)));
      const set = map.get(monIso) || new Set<string>();
      set.add(log.date);
      map.set(monIso, set);
    }
    return map;
  }, [workoutLogs]);

  // Progreso de la semana actual (L M X J V S D) y cálculo de racha de semanas consecutivas
  const { currentWeekStrip, daysTrainedThisWeek, streakWeeks } = useMemo(() => {
    const thisMonday = getMondayOfDate(today);
    const thisMondayIso = toLocalIso(thisMonday);

    const strip = WEEK_LETTERS.map((letter, idx) => {
      const d = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate() + idx);
      const iso = toLocalIso(d);
      return {
        letter,
        iso,
        trained: logsByDate.has(iso),
        isToday: iso === todayIso,
      };
    });

    const daysCount = trainedDaysByWeek.get(thisMondayIso)?.size || 0;

    // Racha: si la semana actual ya cumplió la meta, cuenta desde esta semana hacia atrás;
    // si aún está en curso, cuenta las semanas consecutivas previas cumplidas.
    let streak = 0;
    const cursor = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate());
    if (daysCount >= activeGoal) {
      streak += 1;
    }
    for (let w = 0; w < 104; w++) {
      cursor.setDate(cursor.getDate() - 7);
      const monIso = toLocalIso(cursor);
      const count = trainedDaysByWeek.get(monIso)?.size || 0;
      if (count >= activeGoal) {
        streak += 1;
      } else {
        break;
      }
    }

    return {
      currentWeekStrip: strip,
      daysTrainedThisWeek: daysCount,
      streakWeeks: streak,
    };
  }, [today, todayIso, logsByDate, trainedDaysByWeek, activeGoal]);

  // Filas semanales del mes actual para mostrar badge lateral ✓ META por semana
  const calendarWeeks = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const flatCells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startOffset; i++) flatCells.push({ day: null, iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      flatCells.push({ day: d, iso });
    }
    while (flatCells.length % 7 !== 0) {
      flatCells.push({ day: null, iso: null });
    }

    const weeks: Array<{
      weekKey: string;
      cells: Array<{ day: number | null; iso: string | null }>;
      weekGoalMet: boolean;
      weekDaysCount: number;
    }> = [];

    for (let i = 0; i < flatCells.length; i += 7) {
      const slice = flatCells.slice(i, i + 7);
      const firstValid = slice.find((c) => c.iso);
      const monIso = firstValid?.iso
        ? toLocalIso(getMondayOfDate(parseIsoLocal(firstValid.iso)))
        : `empty_${i}`;
      const weekDaysCount = trainedDaysByWeek.get(monIso)?.size || 0;
      weeks.push({
        weekKey: `${monIso}_${i}`,
        cells: slice,
        weekGoalMet: weekDaysCount >= activeGoal,
        weekDaysCount,
      });
    }

    return weeks;
  }, [year, month, trainedDaysByWeek, activeGoal]);

  const monthLabel = new Date(year, month, 1).toLocaleDateString('es-ES', {
    month: 'long',
    year: 'numeric',
  });

  const selectedLogs = logsByDate.get(selectedDate) || [];

  const goPrevMonth = () => {
    audioEngine.play('click');
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    audioEngine.play('click');
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <div className="editorial-container">
      <div className="section-header-bar" style={{ marginBottom: 20 }}>
        <div>
          <span className="section-kicker">
            AUDITORÍA DE CONSISTENCIA • {workoutLogs.length}{' '}
            {workoutLogs.length === 1 ? 'SESIÓN REGISTRADA' : 'SESIONES REGISTRADAS'}
          </span>
          <h1 className="section-title">Historia</h1>
        </div>
      </div>

      {/* 1. Sistema de Meta Semanal + Racha Activa (Gamificación Minimalista Monocromática) */}
      {savedGoal === null || editingGoal ? (
        <div
          className="history-streak-banner"
          style={{ gridTemplateColumns: '1fr auto', alignItems: 'center' }}
        >
          <div>
            <span className="section-kicker" style={{ marginBottom: 6 }}>
              PROPÓSITO SEMANAL
            </span>
            <h2 style={{ fontSize: 20, fontWeight: 600, color: '#FFFFFF', letterSpacing: '-0.02em' }}>
              ¿Cuál es tu propósito de días de entrenamiento por semana?
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {GOAL_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`goal-pill-btn ${savedGoal === opt ? 'active' : ''}`}
                style={{ width: 44, height: 44, fontSize: 14 }}
                onClick={() => handleSelectGoal(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="history-streak-banner">
          {/* Bloque Racha + Icono geométrico rayo */}
          <div className="streak-hero-group">
            <div className={`streak-icon-orb ${streakWeeks > 0 || daysTrainedThisWeek >= activeGoal ? 'lit' : ''}`}>
              <IconBolt size={20} />
            </div>
            <div>
              <div className="streak-main-value">
                {streakWeeks > 0
                  ? `${streakWeeks} ${streakWeeks === 1 ? 'SEMANA' : 'SEMANAS'} EN RACHA`
                  : `${daysTrainedThisWeek} / ${activeGoal} DÍAS ESTA SEMANA`}
              </div>
              <div className="streak-sub-value">
                {streakWeeks > 0
                  ? `${daysTrainedThisWeek} / ${activeGoal} DÍAS COMPLETADOS ESTA SEMANA`
                  : daysTrainedThisWeek >= activeGoal
                  ? 'META SEMANAL CUMPLIDA'
                  : `FALTAN ${Math.max(0, activeGoal - daysTrainedThisWeek)} DÍAS PARA TU META`}
              </div>
            </div>
          </div>

          {/* Indicador visual de los 7 días de la semana actual (L M X J V S D) */}
          <div className="week-strip-7" aria-label="Progreso de la semana actual">
            {currentWeekStrip.map((day) => (
              <div key={day.iso} className="week-strip-day">
                <span className={`week-strip-letter ${day.isToday ? 'today' : ''}`}>
                  {day.letter}
                </span>
                <span className={`week-strip-bar ${day.trained ? 'done' : ''}`} />
              </div>
            ))}
          </div>

          {/* Selector rápido de Meta Semanal */}
          <div className="goal-pills-cluster">
            <span className="section-kicker" style={{ marginBottom: 0 }}>
              META: {activeGoal} DÍAS / SEMANA
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              {GOAL_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`goal-pill-btn ${activeGoal === opt ? 'active' : ''}`}
                  onClick={() => handleSelectGoal(opt)}
                  title={`Fijar meta en ${opt} días por semana`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. Calendario Alto Contraste + 3. Registros del Día con Mapa Escultórico */}
      <div
        className="routine-workspace-layout"
        style={{ gridTemplateColumns: 'minmax(330px, 460px) minmax(0, 1fr)' }}
      >
        {/* Calendario Mensual */}
        <div className="history-calendar-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 18,
            }}
          >
            <button type="button" className="btn-ghost-hairline" onClick={goPrevMonth}>
              ←
            </button>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: '#FFFFFF',
              }}
            >
              {monthLabel}
            </span>
            <button type="button" className="btn-ghost-hairline" onClick={goNextMonth}>
              →
            </button>
          </div>

          {/* Cabecera días + columna meta */}
          <div className="calendar-week-row" style={{ marginBottom: 8 }}>
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                style={{
                  textAlign: 'center',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: '#A1A1AA',
                  paddingBottom: 6,
                }}
              >
                {w}
              </div>
            ))}
            <div
              style={{
                textAlign: 'right',
                fontFamily: 'var(--font-mono)',
                fontSize: 9,
                letterSpacing: '0.08em',
                color: '#71717A',
                paddingBottom: 6,
              }}
            >
              META
            </div>
          </div>

          {/* Filas por semana con resaltado de semanas cumplidas (✓ META) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {calendarWeeks.map((week) => (
              <div key={week.weekKey} className="calendar-week-row">
                {week.cells.map((cell, idx) => {
                  if (!cell.day || !cell.iso) {
                    return <div key={`empty_${idx}`} />;
                  }
                  const dayLogs = logsByDate.get(cell.iso) || [];
                  const hasLog = dayLogs.length > 0;
                  const isSelected = selectedDate === cell.iso;
                  const isToday = cell.iso === todayIso;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => {
                        audioEngine.play('click');
                        setSelectedDate(cell.iso!);
                      }}
                      className={`calendar-day-cell ${hasLog ? 'has-log' : ''} ${
                        isSelected ? 'selected' : ''
                      } ${isToday ? 'is-today' : ''}`}
                    >
                      <span>{cell.day}</span>
                      <span className="calendar-dots-row">
                        {dayLogs.slice(0, 2).map((l) => (
                          <span key={l.id} className="calendar-dot" />
                        ))}
                      </span>
                    </button>
                  );
                })}

                {/* Indicador lateral de meta semanal cumplida */}
                <span className={`calendar-week-goal-badge ${week.weekGoalMet ? '' : 'pending'}`}>
                  {week.weekGoalMet ? '✓ META' : `${week.weekDaysCount}/${activeGoal}`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Detalle del día seleccionado */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="section-kicker" style={{ marginBottom: 0, color: '#D4D4D8' }}>
              REGISTRO DEL {selectedDate}
              {selectedLogs.length > 0 ? ` • ${selectedLogs.length} ${selectedLogs.length === 1 ? 'SESIÓN' : 'SESIONES'}` : ''}
            </span>
          </div>

          {selectedLogs.length === 0 ? (
            <div
              style={{
                padding: '56px 24px',
                background: '#090909',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 16,
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: '#71717A',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14,
                textAlign: 'center',
              }}
            >
              <GymRoutineLogo className="w-10 h-10 gym-logo-watermark" />
              <span>No hay entrenamientos registrados en esta fecha.</span>
            </div>
          ) : (
            selectedLogs.map((log) => {
              const allExercises: RoutineExercise[] = [];
              for (const blk of log.blocksSnapshot || []) {
                if (blk.exerciseA) allExercises.push(blk.exerciseA);
                if (blk.isSuperserie && blk.exerciseB) allExercises.push(blk.exerciseB);
              }
              const musclesList = Object.keys(log.musclesWorked || {});

              return (
                <div key={log.id} className="history-log-card">
                  {/* Columna izquierda: Métricas + Músculos + Desglose limpio de ejercicios */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
                    <div>
                      <h2
                        style={{
                          fontSize: 'clamp(1.2rem, 1.5vw, 1.5rem)',
                          fontWeight: 600,
                          color: '#FFFFFF',
                          letterSpacing: '-0.02em',
                          marginBottom: 6,
                        }}
                      >
                        {log.routineTitle}
                      </h2>
                      <div
                        className="tabular-nums"
                        style={{ fontSize: 12, color: '#D4D4D8', letterSpacing: '0.06em' }}
                      >
                        {formatMin(log.durationSec)} MIN &nbsp;·&nbsp; {log.completedSets} SERIES &nbsp;·&nbsp;{' '}
                        {log.totalVolumeKg.toLocaleString('es-ES')} KG
                        {log.prCount > 0 ? ` · ${log.prCount} PR` : ''}
                      </div>
                    </div>

                    {musclesList.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {musclesList.map((m) => (
                          <span
                            key={m}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 9.5,
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              padding: '3px 8px',
                              borderRadius: 9999,
                              border: '1px solid rgba(255,255,255,0.18)',
                              color: '#F4F4F5',
                            }}
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Desglose limpio de ejercicios realizados con series y peso máximo */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {allExercises.map((ex) => {
                        const completed = ex.sets.filter((s) => s.completed);
                        const setsCount = completed.length > 0 ? completed.length : ex.sets.length;
                        const weights = completed
                          .map((s) => s.weight)
                          .filter((w): w is number => w !== null && w > 0);
                        const maxWeight = weights.length > 0 ? Math.max(...weights) : null;

                        return (
                          <div
                            key={ex.uid}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 12,
                              padding: '9px 12px',
                              background: 'rgba(255, 255, 255, 0.03)',
                              border: '1px solid rgba(255, 255, 255, 0.07)',
                              borderRadius: 8,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 13,
                                fontWeight: 500,
                                color: '#F4F4F5',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {ex.name}
                            </span>
                            <span
                              className="tabular-nums"
                              style={{ fontSize: 11.5, color: '#A1A1AA', whiteSpace: 'nowrap', flexShrink: 0 }}
                            >
                              {maxWeight !== null ? `${maxWeight} kg · ` : ''}
                              {setsCount} {setsCount === 1 ? 'serie' : 'series'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Columna derecha: Mapa Anatómico Escultórico Ampliado y Luminoso */}
                  <div className="history-log-map-box">
                    <FullBodyAnatomyMap
                      mode="heatmap"
                      musclesWorked={log.musclesWorked}
                      brighter={true}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
