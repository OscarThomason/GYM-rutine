import React, { useState, useRef, useMemo, useEffect } from 'react';
import type { BodyMeasurements, Routine, RoutineExercise, RoutineVisibility, UserProfile } from '../../core/types';
import { flattenRoutineBlocks } from '../../core/types';
import { useAuth } from '../../store/AuthContext';
import { useSession } from '../../store/SessionContext';
import { useRoutines } from '../../store/RoutineContext';
import { FullBodyAnatomyMap } from '../../design-system/biomechanics/FullBodyAnatomyMap';
import {
  Button3D,
  GymRoutineLogo,
  IconArrowRight,
  IconCamera,
  IconCheck,
  IconGlobe,
  IconLock,
  IconPencil,
  IconShare,
  IconStar,
} from '../../design-system/primitives';
import { audioEngine } from '../../core/audio/audioEngine';
import { compressImageFile, getInitials } from '../../core/storage/imageUtils';
import { resolveAssetUrl } from '../../core/utils/assets';

const MEASUREMENT_FIELDS: Array<{ key: keyof BodyMeasurements; label: string }> = [
  { key: 'shoulders', label: 'Hombros (cm)' },
  { key: 'chest', label: 'Pecho (cm)' },
  { key: 'back', label: 'Espalda (cm)' },
  { key: 'arm_left', label: 'Brazos / Bíceps (cm)' },
  { key: 'forearm_left', label: 'Antebrazo (cm)' },
  { key: 'waist', label: 'Cintura (cm)' },
  { key: 'hips', label: 'Cadera (cm)' },
  { key: 'thigh_left', label: 'Muslos (cm)' },
  { key: 'calf_left', label: 'Pantorrilla (cm)' },
  { key: 'neck', label: 'Cuello (cm)' },
];

function normalizeText(value = ''): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function isFreeWeightExercise(ex: RoutineExercise): boolean {
  const eq = normalizeText(ex.equipment);
  const name = normalizeText(ex.name);

  if (eq === 'barra' || eq === 'mancuernas' || eq === 'mancuerna' || eq === 'pesa rusa') {
    return true;
  }
  if (/mancuerna|dumbbell|kettlebell|pesa rusa|peso libre|barbell/.test(eq)) {
    return true;
  }
  if (/barra/.test(eq) && !/dominadas|pull/.test(eq)) {
    return true;
  }
  if (
    (/con barra|mancuerna|pesa rusa|kettlebell|disco/.test(name) &&
      !/polea|maquina|cable/.test(eq))
  ) {
    return true;
  }
  return false;
}

export interface ProfileViewProps {
  onOpenRoutine?: (routineId: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onOpenRoutine }) => {
  const { profile, updateProfile } = useAuth();
  const { workoutLogs } = useSession();
  const { routines, toggleFavoriteRoutine, setRoutineVisibility } = useRoutines();

  const [draft, setDraft] = useState<UserProfile | null>(profile);
  const [activeKey, setActiveKey] = useState<keyof BodyMeasurements | null>('chest');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Edición inline de identidad y biometría base
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [editingBiometrics, setEditingBiometrics] = useState(false);

  // Rutinas favoritas: pestaña Privadas | Públicas + modo gestionar
  const [favTab, setFavTab] = useState<RoutineVisibility>('private');
  const [manageAllRoutines, setManageAllRoutines] = useState(false);
  const [copiedRoutineId, setCopiedRoutineId] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const inputRefs = useRef<Partial<Record<keyof BodyMeasurements, HTMLInputElement | null>>>({});
  const autoSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  // 4 métricas reales calculadas desde el historial de sesiones (workoutLogs)
  const trainingStats = useMemo(() => {
    const uniqueDays = new Set<string>();
    let totalDurationSec = 0;
    let freeWeightVolumeKg = 0;

    for (const log of workoutLogs) {
      if (log.date) uniqueDays.add(log.date);
      totalDurationSec += Math.max(0, log.durationSec || 0);

      for (const blk of log.blocksSnapshot || []) {
        const exList = [blk.exerciseA, blk.exerciseB].filter(Boolean) as RoutineExercise[];
        for (const ex of exList) {
          if (!isFreeWeightExercise(ex)) continue;
          for (const s of ex.sets || []) {
            if (!s.completed) continue;
            const rawWeight = s.weight ?? 0;
            const rawReps = s.reps ?? 0;
            if (rawWeight <= 0 || rawReps <= 0) continue;
            const weightKg = s.unit === 'lb' ? rawWeight * 0.453592 : rawWeight;
            freeWeightVolumeKg += Math.round(weightKg * rawReps);
          }
        }
      }
    }

    const avgMinutes =
      workoutLogs.length > 0 ? Math.max(1, Math.round(totalDurationSec / workoutLogs.length / 60)) : 0;

    return {
      trainedDays: uniqueDays.size,
      avgMinutes,
      freeWeightVolumeKg,
    };
  }, [workoutLogs]);

  // Clasificación de rutinas favoritas públicas y privadas
  const { publicFavorites, privateFavorites } = useMemo(() => {
    const pub: Routine[] = [];
    const priv: Routine[] = [];
    for (const r of routines) {
      if (!r.isFavorite) continue;
      if (r.visibility === 'public') {
        pub.push(r);
      } else {
        priv.push(r);
      }
    }
    return { publicFavorites: pub, privateFavorites: priv };
  }, [routines]);

  if (!draft) return null;

  const scheduleAutoSave = (nextProfile: UserProfile) => {
    setDraft(nextProfile);
    setSaveState('saving');
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      updateProfile(nextProfile);
      setSaveState('saved');
      window.setTimeout(() => setSaveState('idle'), 1600);
    }, 420);
  };

  const commitImmediate = (nextProfile: UserProfile) => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    setDraft(nextProfile);
    updateProfile(nextProfile);
    audioEngine.play('setComplete');
    setSaveState('saved');
    window.setTimeout(() => setSaveState('idle'), 1600);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1440, 540, 0.82);
      commitImmediate({ ...draft, coverUrl: dataUrl });
    } catch {
      // Silencioso si el archivo no es imagen
    }
    e.target.value = '';
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 360, 0.86);
      commitImmediate({ ...draft, avatarUrl: dataUrl });
    } catch {
      // Silencioso si el archivo no es imagen
    }
    e.target.value = '';
  };

  const handleSelectOnMap = (key: keyof BodyMeasurements) => {
    audioEngine.play('click');
    setActiveKey(key);
    const inputEl = inputRefs.current[key];
    if (inputEl) {
      inputEl.focus();
      inputEl.select();
    }
  };

  const handleShareRoutine = async (routine: Routine) => {
    audioEngine.play('click');
    const exercisesCount = flattenRoutineBlocks(routine.blocks).length;
    const shareCode = `GYM-${routine.id.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase()}`;
    const shareUrl = `${window.location.origin}/?routine=${encodeURIComponent(routine.id)}&code=${shareCode}`;
    const summaryText = `${routine.title} (${routine.category} • ${exercisesCount} ejercicios) — ${shareUrl}`;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summaryText);
      }
    } catch {
      // Fallback silencioso
    }
    setCopiedRoutineId(routine.id);
    window.setTimeout(() => {
      setCopiedRoutineId((prev) => (prev === routine.id ? null : prev));
    }, 1800);
  };

  const activeFavorites = favTab === 'public' ? publicFavorites : privateFavorites;
  const formattedEmailOrHandle = draft.email?.trim()
    ? draft.email.trim()
    : `@${draft.username}`;

  return (
    <div className="editorial-container">
      {/* ====================================================================
          1. CABECERA DE PERFIL: PORTADA PANORÁMICA + AVATAR CIRCULAR CENTRADO
          ==================================================================== */}
      <section className="profile-hero-shell">
        <div className="profile-cover-banner">
          <img
            src={resolveAssetUrl(draft.coverUrl || 'muscles/pull.jpg')}
            alt="Portada del atleta"
            className={`profile-cover-img ${draft.coverUrl ? 'custom' : 'default'}`}
          />
          <div className="profile-cover-vignette" />

          <div className="profile-cover-actions">
            {draft.coverUrl && (
              <button
                type="button"
                className="profile-cover-text-btn"
                onClick={() => commitImmediate({ ...draft, coverUrl: null })}
                title="Restaurar portada editorial"
              >
                Restaurar
              </button>
            )}
            <button
              type="button"
              className="profile-cover-camera-btn"
              onClick={() => {
                audioEngine.play('click');
                coverInputRef.current?.click();
              }}
              aria-label="Cambiar foto de portada"
              title="Cambiar foto de portada"
            >
              <IconCamera size={16} />
            </button>
          </div>

          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleCoverUpload}
          />
        </div>

        {/* Avatar Circular Superpuesto Centrado */}
        <div className="profile-identity-stack">
          <div
            className="profile-avatar-frame"
            onClick={() => {
              audioEngine.play('click');
              avatarInputRef.current?.click();
            }}
            role="button"
            tabIndex={0}
            aria-label="Cambiar foto de perfil"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                avatarInputRef.current?.click();
              }
            }}
          >
            {draft.avatarUrl ? (
              <img src={draft.avatarUrl} alt={draft.displayName} className="profile-avatar-img" />
            ) : (
              <span className="profile-avatar-initials">{getInitials(draft.displayName)}</span>
            )}
            <div className="profile-avatar-hover">
              <IconCamera size={18} />
            </div>
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleAvatarUpload}
          />

          {/* Identidad del Atleta (Centrada debajo del Avatar) */}
          {!editingIdentity ? (
            <div className="profile-identity-text">
              <div className="profile-name-row">
                <h1 className="profile-athlete-name">{draft.displayName || draft.username}</h1>
                <button
                  type="button"
                  className="profile-inline-edit-btn"
                  onClick={() => {
                    audioEngine.play('click');
                    setEditingIdentity(true);
                  }}
                  aria-label="Editar identidad del atleta"
                  title="Editar nombre, correo o gimnasio"
                >
                  <IconPencil size={14} />
                </button>
              </div>
              <p className="profile-athlete-sub">
                <span>{formattedEmailOrHandle}</span>
                <span className="profile-sub-sep">•</span>
                <span>{draft.gymName || 'Estudio Principal'}</span>
              </p>
            </div>
          ) : (
            <form
              className="profile-identity-inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                commitImmediate(draft);
                setEditingIdentity(false);
              }}
            >
              <div className="profile-inline-fields-grid">
                <input
                  type="text"
                  className="hairline-input"
                  value={draft.displayName}
                  placeholder="Nombre del atleta"
                  onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                  autoFocus
                />
                <input
                  type="email"
                  className="hairline-input"
                  value={draft.email || ''}
                  placeholder="correo@gmail.com"
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                />
                <input
                  type="text"
                  className="hairline-input"
                  value={draft.gymName}
                  placeholder="Gimnasio base"
                  onChange={(e) => setDraft({ ...draft, gymName: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn-ghost-hairline"
                  onClick={() => {
                    setDraft(profile);
                    setEditingIdentity(false);
                  }}
                >
                  Cancelar
                </button>
                <Button3D type="submit" size="sm">
                  Guardar
                </Button3D>
              </div>
            </form>
          )}
        </div>

        {/* ====================================================================
            2. FILA DE 4 MÉTRICAS REALES DE ENTRENAMIENTO (DIVISORES HAIRLINE)
            ==================================================================== */}
        <div className="profile-metrics-strip">
          <div className="profile-metric-cell">
            <span className="profile-metric-value tabular-nums">
              {trainingStats.trainedDays}{' '}
              <span className="profile-metric-unit">
                {trainingStats.trainedDays === 1 ? 'DÍA' : 'DÍAS'}
              </span>
            </span>
            <span className="profile-metric-label">Días Entrenados</span>
          </div>

          <div className="profile-metric-cell">
            <span className="profile-metric-value tabular-nums">
              {trainingStats.avgMinutes} <span className="profile-metric-unit">MIN</span>
            </span>
            <span className="profile-metric-label">Tiempo Promedio</span>
          </div>

          <div className="profile-metric-cell">
            <span className="profile-metric-value tabular-nums">
              {trainingStats.freeWeightVolumeKg.toLocaleString('es-ES')}{' '}
              <span className="profile-metric-unit">KG</span>
            </span>
            <span className="profile-metric-label">Volumen Pesos Libres</span>
          </div>

          <div className="profile-metric-cell interactive">
            {!editingBiometrics ? (
              <button
                type="button"
                className="profile-biometric-trigger"
                onClick={() => {
                  audioEngine.play('click');
                  setEditingBiometrics(true);
                }}
                title="Clic para editar peso y altura"
              >
                <span className="profile-metric-value tabular-nums">
                  {draft.weightKg} <span className="profile-metric-unit">KG</span>
                  <span className="profile-metric-dot">•</span>
                  {draft.heightCm} <span className="profile-metric-unit">CM</span>
                </span>
                <span className="profile-metric-label">
                  Biometría Base <IconPencil size={11} />
                </span>
              </button>
            ) : (
              <div className="profile-biometric-inline-editor">
                <div className="profile-biometric-inputs">
                  <label className="profile-mini-bio-field">
                    <input
                      type="number"
                      step="0.5"
                      className="tabular-nums"
                      value={draft.weightKg}
                      onChange={(e) =>
                        scheduleAutoSave({
                          ...draft,
                          weightKg: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                    <span>KG</span>
                  </label>
                  <span style={{ color: '#52525B' }}>•</span>
                  <label className="profile-mini-bio-field">
                    <input
                      type="number"
                      className="tabular-nums"
                      value={draft.heightCm}
                      onChange={(e) =>
                        scheduleAutoSave({
                          ...draft,
                          heightCm: parseInt(e.target.value, 10) || 0,
                        })
                      }
                    />
                    <span>CM</span>
                  </label>
                  <button
                    type="button"
                    className="profile-bio-done-btn"
                    onClick={() => {
                      commitImmediate(draft);
                      setEditingBiometrics(false);
                    }}
                    aria-label="Listo"
                  >
                    <IconCheck size={13} />
                  </button>
                </div>
                <span className="profile-metric-label">Biometría Base</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. RUTINAS FAVORITAS (PÚBLICAS Y PRIVADAS)
          ==================================================================== */}
      <section className="profile-section-card">
        <div className="profile-section-header">
          <div>
            <span className="section-kicker" style={{ marginBottom: 4 }}>
              CURADURÍA PERSONAL DEL ATLETA
            </span>
            <h2 className="profile-section-title">Rutinas Favoritas</h2>
          </div>

          <div className="profile-fav-controls">
            <div className="profile-segmented-tabs" role="tablist" aria-label="Visibilidad de favoritas">
              <button
                type="button"
                role="tab"
                aria-selected={favTab === 'private'}
                className={`profile-tab-btn ${favTab === 'private' ? 'active' : ''}`}
                onClick={() => {
                  audioEngine.play('click');
                  setFavTab('private');
                }}
              >
                <IconLock size={13} />
                <span>Privadas</span>
                <span className="profile-tab-count tabular-nums">{privateFavorites.length}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={favTab === 'public'}
                className={`profile-tab-btn ${favTab === 'public' ? 'active' : ''}`}
                onClick={() => {
                  audioEngine.play('click');
                  setFavTab('public');
                }}
              >
                <IconGlobe size={13} />
                <span>Públicas</span>
                <span className="profile-tab-count tabular-nums">{publicFavorites.length}</span>
              </button>
            </div>

            <button
              type="button"
              className={`btn-ghost-hairline ${manageAllRoutines ? 'active-manage' : ''}`}
              onClick={() => {
                audioEngine.play('click');
                setManageAllRoutines((v) => !v);
              }}
            >
              {manageAllRoutines ? 'Cerrar gestor' : 'Gestionar rutinas'}
            </button>
          </div>
        </div>

        {/* Lista de favoritas según pestaña activa */}
        {activeFavorites.length > 0 ? (
          <div className="profile-fav-grid">
            {activeFavorites.map((routine) => {
              const exercisesCount = flattenRoutineBlocks(routine.blocks).length;
              const isPublic = routine.visibility === 'public';
              const isCopied = copiedRoutineId === routine.id;

              return (
                <div key={routine.id} className="profile-fav-card">
                  <div className="profile-fav-card-top">
                    <span className="profile-visibility-badge">
                      {isPublic ? <IconGlobe size={11} /> : <IconLock size={11} />}
                      <span>{isPublic ? 'PÚBLICA' : 'PRIVADA'}</span>
                    </span>

                    <div className="profile-fav-icon-actions">
                      <button
                        type="button"
                        className="profile-mini-icon-btn"
                        title={isPublic ? 'Cambiar a Privada' : 'Cambiar a Pública'}
                        onClick={() => {
                          audioEngine.play('click');
                          setRoutineVisibility(routine.id, isPublic ? 'private' : 'public');
                        }}
                      >
                        {isPublic ? <IconLock size={13} /> : <IconGlobe size={13} />}
                      </button>

                      {isPublic && (
                        <button
                          type="button"
                          className="profile-mini-icon-btn"
                          title="Copiar enlace compartible"
                          onClick={() => handleShareRoutine(routine)}
                        >
                          {isCopied ? <IconCheck size={13} /> : <IconShare size={13} />}
                        </button>
                      )}

                      <button
                        type="button"
                        className="profile-mini-icon-btn active"
                        title="Quitar de favoritas"
                        onClick={() => {
                          audioEngine.play('click');
                          toggleFavoriteRoutine(routine.id);
                        }}
                      >
                        <IconStar size={14} filled />
                      </button>
                    </div>
                  </div>

                  <div
                    className="profile-fav-card-body"
                    onClick={() => onOpenRoutine?.(routine.id)}
                    role={onOpenRoutine ? 'button' : undefined}
                    tabIndex={onOpenRoutine ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (onOpenRoutine && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onOpenRoutine(routine.id);
                      }
                    }}
                  >
                    <h3 className="profile-fav-title">{routine.title}</h3>
                    <div className="profile-fav-meta">
                      <span>{routine.category}</span>
                      <span>•</span>
                      <span>
                        {exercisesCount} {exercisesCount === 1 ? 'EJERCICIO' : 'EJERCICIOS'}
                      </span>
                    </div>
                  </div>

                  <div className="profile-fav-card-footer">
                    <span className="profile-fav-hint">
                      {isCopied
                        ? 'ENLACE COPIADO AL PORTAPAPELES'
                        : isPublic
                        ? 'VISIBLE EN PERFIL PÚBLICO'
                        : 'USO ESTRICTAMENTE PERSONAL'}
                    </span>
                    {onOpenRoutine && (
                      <button
                        type="button"
                        className="profile-open-routine-btn"
                        onClick={() => onOpenRoutine(routine.id)}
                        aria-label={`Abrir ${routine.title}`}
                      >
                        <IconArrowRight size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="profile-fav-empty">
            <GymRoutineLogo className="w-10 h-10 gym-logo-watermark" />
            <span>
              No tienes rutinas favoritas {favTab === 'public' ? 'públicas' : 'privadas'} aún.
              Marca cualquier rutina con la estrella para fijarla aquí.
            </span>
          </div>
        )}

        {/* Selector rápido para marcar/desmarcar favoritas y alternar Pública/Privada en 1 clic */}
        {(manageAllRoutines || activeFavorites.length === 0) && routines.length > 0 && (
          <div className="profile-all-routines-drawer">
            <span className="section-kicker" style={{ marginBottom: 10 }}>
              TODAS TUS RUTINAS • MARCA CON ESTRELLA Y ELIGE VISIBILIDAD
            </span>
            <div className="profile-all-routines-list">
              {routines.map((r) => {
                const isFav = Boolean(r.isFavorite);
                const isPub = r.visibility === 'public';
                const count = flattenRoutineBlocks(r.blocks).length;

                return (
                  <div key={r.id} className="profile-routine-toggle-row">
                    <button
                      type="button"
                      className={`profile-star-toggle ${isFav ? 'active' : ''}`}
                      onClick={() => {
                        audioEngine.play('click');
                        toggleFavoriteRoutine(r.id, favTab);
                      }}
                      title={isFav ? 'Quitar de favoritas' : 'Marcar como favorita'}
                    >
                      <IconStar size={15} filled={isFav} />
                    </button>

                    <div className="profile-routine-toggle-info">
                      <span className="profile-routine-toggle-name">{r.title}</span>
                      <span className="profile-routine-toggle-sub">
                        {r.category} • {count} {count === 1 ? 'ej.' : 'ejs.'}
                      </span>
                    </div>

                    <div className="profile-routine-toggle-vis">
                      <button
                        type="button"
                        className={`profile-vis-pill ${isFav && !isPub ? 'active' : ''}`}
                        onClick={() => {
                          audioEngine.play('click');
                          setRoutineVisibility(r.id, 'private');
                        }}
                      >
                        <IconLock size={11} />
                        <span>Privada</span>
                      </button>
                      <button
                        type="button"
                        className={`profile-vis-pill ${isFav && isPub ? 'active' : ''}`}
                        onClick={() => {
                          audioEngine.play('click');
                          setRoutineVisibility(r.id, 'public');
                        }}
                      >
                        <IconGlobe size={11} />
                        <span>Pública</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ====================================================================
          4. MAPA BIOMÉTRICO INTERACTIVO Y ANTROPOMETRÍA (CON GUARDADO AUTOMÁTICO)
          ==================================================================== */}
      <section className="profile-section-card" style={{ marginTop: 24 }}>
        <div className="profile-section-header" style={{ marginBottom: 20 }}>
          <div>
            <span className="section-kicker" style={{ marginBottom: 4 }}>
              ANTROPOMETRÍA INTERACTIVA • MAPA CORPORAL
            </span>
            <h2 className="profile-section-title">Biometría y Medidas</h2>
          </div>

          <span className="profile-autosave-indicator">
            {saveState === 'saving'
              ? 'GUARDANDO...'
              : saveState === 'saved'
              ? 'CAMBIOS GUARDADOS'
              : 'GUARDADO AUTOMÁTICO ACTIVO'}
          </span>
        </div>

        <div className="profile-biometrics-layout">
          {/* Mapa corporal con columnas laterales limpias (cero solapamiento en ANTEBRAZO ni bordes) */}
          <div className="profile-map-stage-wrap">
            <FullBodyAnatomyMap
              mode="measurements"
              measurements={draft.measurements}
              activeMeasurementKey={activeKey}
              onSelectMeasurement={handleSelectOnMap}
            />
            <span className="profile-map-caption">
              TOCA UNA LÍNEA GUÍA PARA EDITAR LA MEDIDA
            </span>
          </div>

          {/* Formulario de biometría con guardado automático */}
          <div className="profile-measurements-panel">
            <div className="profile-base-bio-grid">
              <div className="hairline-field">
                <label htmlFor="bio-weight" className="hairline-label">
                  Peso corporal (kg)
                </label>
                <input
                  id="bio-weight"
                  type="number"
                  step="0.5"
                  className="hairline-input tabular-nums"
                  value={draft.weightKg}
                  onChange={(e) =>
                    scheduleAutoSave({
                      ...draft,
                      weightKg: parseFloat(e.target.value) || 0,
                    })
                  }
                />
              </div>

              <div className="hairline-field">
                <label htmlFor="bio-height" className="hairline-label">
                  Altura (cm)
                </label>
                <input
                  id="bio-height"
                  type="number"
                  className="hairline-input tabular-nums"
                  value={draft.heightCm}
                  onChange={(e) =>
                    scheduleAutoSave({
                      ...draft,
                      heightCm: parseInt(e.target.value, 10) || 0,
                    })
                  }
                />
              </div>
            </div>

            <div>
              <span className="section-kicker" style={{ marginBottom: 14 }}>
                ANTROPOMETRÍA EN CENTÍMETROS
              </span>
              <div className="profile-measurements-grid">
                {MEASUREMENT_FIELDS.map((f) => {
                  const isFocused = activeKey === f.key;
                  return (
                    <div
                      key={f.key}
                      className="hairline-field"
                      onMouseEnter={() => setActiveKey(f.key)}
                    >
                      <label
                        htmlFor={`measure_${f.key}`}
                        className="hairline-label"
                        style={{ color: isFocused ? '#FFFFFF' : undefined }}
                      >
                        {f.label}
                      </label>
                      <input
                        ref={(el) => {
                          inputRefs.current[f.key] = el;
                        }}
                        id={`measure_${f.key}`}
                        type="number"
                        step="0.5"
                        className="hairline-input tabular-nums"
                        style={{
                          borderBottomColor: isFocused ? '#FFFFFF' : undefined,
                        }}
                        value={draft.measurements[f.key] ?? 0}
                        onFocus={() => setActiveKey(f.key)}
                        onChange={(e) =>
                          scheduleAutoSave({
                            ...draft,
                            measurements: {
                              ...draft.measurements,
                              [f.key]: parseFloat(e.target.value) || 0,
                            },
                          })
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
