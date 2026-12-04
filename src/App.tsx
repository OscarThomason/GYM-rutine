import React, { useState } from 'react';
import type { AppView, Routine } from './core/types';
import { useAuth } from './store/AuthContext';
import { useSession } from './store/SessionContext';
import { audioEngine } from './core/audio/audioEngine';
import {
  CatalogNavIcon,
  CreateRoutineNavIcon,
  GymRoutineLogo,
  HistoryNavIcon,
  IconLogout,
  IconVolumeOff,
  IconVolumeOn,
  ProfileNavIcon,
  RoutinesNavIcon,
} from './design-system/primitives';
import { AuthView } from './features/auth/AuthView';
import { RoutinesGridView } from './features/routines/RoutinesGridView';
import { RoutineDetailView } from './features/routines/RoutineDetailView';
import { RoutineBuilderView } from './features/routines/RoutineBuilderView';
import { CatalogView } from './features/catalog/CatalogView';
import { RoutineCartDock } from './features/catalog/RoutineCartDock';
import { HistoryView } from './features/history/HistoryView';
import { ProfileView } from './features/history/ProfileView';
import { WorkoutSummaryModal } from './features/workout/WorkoutSummaryModal';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const App: React.FC = () => {
  const { user, authLoading, logout } = useAuth();
  const { session, dismissCompletedSummary } = useSession();

  const [view, setView] = useState<AppView>('routines');
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => audioEngine.isEnabled());

  if (authLoading) {
    return (
      <div className="auth-stage">
        <GymRoutineLogo className="w-12 h-12 text-white gym-logo-auth" />
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const isSessionRunning = session.status === 'ACTIVE' || session.status === 'RESTING';

  const navigate = (nextView: AppView) => {
    audioEngine.play('click');
    if (nextView === 'builder') {
      setEditingRoutine(null);
    }
    setView(nextView);
  };

  const openRoutine = (routineId: string) => {
    setSelectedRoutineId(routineId);
    setView('routine-detail');
  };

  const openEditRoutine = (routine: Routine) => {
    setEditingRoutine(routine);
    setView('builder');
  };

  const returnToActiveSession = () => {
    if (!session.routineId) return;
    audioEngine.play('click');
    setSelectedRoutineId(session.routineId);
    setView('routine-detail');
  };

  const handleToggleSound = () => {
    setSoundEnabled(audioEngine.toggle());
  };

  return (
    <>
      {/* Header Arquitectónico: sin texto redundante, iconos lineales 1.5px + indicador sesión activa + sonido */}
      <header className="arch-header">
        <div className="arch-header-left">
          <button
            type="button"
            className="arch-logo-btn"
            onClick={() => navigate('routines')}
            aria-label="Inicio"
          >
            <GymRoutineLogo className="w-8 h-8 text-white gym-logo-header" />
          </button>

          <nav className="arch-icon-nav" aria-label="Navegación principal">
            <button
              type="button"
              className={`arch-nav-icon-btn ${view === 'routines' || view === 'routine-detail' ? 'active' : ''}`}
              onClick={() => navigate('routines')}
              aria-label="Mis Rutinas"
            >
              <RoutinesNavIcon active={view === 'routines' || view === 'routine-detail'} />
              <span className="arch-tooltip">Mis Rutinas</span>
            </button>

            <button
              type="button"
              className={`arch-nav-icon-btn ${view === 'builder' ? 'active' : ''}`}
              onClick={() => navigate('builder')}
              aria-label="Nueva Rutina"
            >
              <CreateRoutineNavIcon active={view === 'builder'} />
              <span className="arch-tooltip">Nueva Rutina</span>
            </button>

            <button
              type="button"
              className={`arch-nav-icon-btn ${view === 'catalog' ? 'active' : ''}`}
              onClick={() => navigate('catalog')}
              aria-label="Catálogo"
            >
              <CatalogNavIcon active={view === 'catalog'} />
              <span className="arch-tooltip">Catálogo</span>
            </button>

            <button
              type="button"
              className={`arch-nav-icon-btn ${view === 'history' ? 'active' : ''}`}
              onClick={() => navigate('history')}
              aria-label="Historia"
            >
              <HistoryNavIcon active={view === 'history'} />
              <span className="arch-tooltip">Historia</span>
            </button>

            <button
              type="button"
              className={`arch-nav-icon-btn ${view === 'profile' ? 'active' : ''}`}
              onClick={() => navigate('profile')}
              aria-label="Perfil"
            >
              <ProfileNavIcon active={view === 'profile'} />
              <span className="arch-tooltip">Perfil</span>
            </button>
          </nav>
        </div>

        {/* Centro: Indicador limpio de sesión activa (solo cuando está ACTIVE o RESTING) */}
        <div className="arch-header-center">
          {isSessionRunning && (
            <button
              type="button"
              className="arch-session-indicator"
              onClick={returnToActiveSession}
              title="Volver al entrenamiento activo"
            >
              <span>{session.routineTitle}</span>
              <span className="tabular-nums">{formatClock(session.elapsedSec)}</span>
              {session.isPaused ? (
                <span className="arch-session-phase">PAUSADO</span>
              ) : (
                session.status === 'RESTING' &&
                session.rest && (
                  <span className="arch-session-phase tabular-nums">
                    DESCANSO {formatClock(session.rest.remainingSec)}
                  </span>
                )
              )}
            </button>
          )}
        </div>

        {/* Derecha: Sonido minimalista y salir */}
        <div className="arch-header-right">
          <button
            type="button"
            className={`arch-nav-icon-btn ${soundEnabled ? 'active' : ''}`}
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
          >
            {soundEnabled ? <IconVolumeOn size={17} /> : <IconVolumeOff size={17} />}
            <span className="arch-tooltip">{soundEnabled ? 'Sonido Activo' : 'Silenciado'}</span>
          </button>

          <button
            type="button"
            className="arch-nav-icon-btn"
            onClick={logout}
            aria-label="Cerrar sesión"
          >
            <IconLogout size={17} />
            <span className="arch-tooltip">Salir</span>
          </button>
        </div>
      </header>

      <main className={`app-shell-main ${isSessionRunning ? 'has-active-session' : ''}`}>
        {view === 'routines' && (
          <RoutinesGridView
            onOpenRoutine={openRoutine}
            onCreateRoutine={() => navigate('builder')}
            onEditRoutine={openEditRoutine}
          />
        )}

        {view === 'routine-detail' && selectedRoutineId && (
          <RoutineDetailView
            routineId={selectedRoutineId}
            onBack={() => navigate('routines')}
            onEditRoutine={openEditRoutine}
          />
        )}

        {view === 'builder' && (
          <RoutineBuilderView
            initialRoutine={editingRoutine}
            onSaved={(savedId) => {
              setEditingRoutine(null);
              openRoutine(savedId);
            }}
            onCancel={() => {
              setEditingRoutine(null);
              navigate('routines');
            }}
          />
        )}

        {view === 'catalog' && <CatalogView />}
        {view === 'history' && <HistoryView />}
        {view === 'profile' && <ProfileView onOpenRoutine={openRoutine} />}
      </main>

      {/* Tablita Flotante y Bandeja Acumulativa de Construcción de Rutina */}
      <RoutineCartDock onRoutineSaved={openRoutine} />

      {/* Cierre de Sesión Minimalista (3 Pilares) */}
      {session.status === 'COMPLETED' && session.lastCompletedLog && (
        <WorkoutSummaryModal
          log={session.lastCompletedLog}
          onClose={() => {
            dismissCompletedSummary();
            navigate('routines');
          }}
        />
      )}
    </>
  );
};
