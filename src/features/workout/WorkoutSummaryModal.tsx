import React, { useEffect } from 'react';
import type { WorkoutLog } from '../../core/types';
import { FullBodyAnatomyMap } from '../../design-system/biomechanics/FullBodyAnatomyMap';
import { Button3D } from '../../design-system/primitives';

interface WorkoutSummaryModalProps {
  log: WorkoutLog | null;
  onClose: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Cierre de Sesión Minimalista: Layout flexible scrollable, botón × superior, tecla Escape y botón Guardar y Cerrar siempre visible
export const WorkoutSummaryModal: React.FC<WorkoutSummaryModalProps> = ({ log, onClose }) => {
  useEffect(() => {
    if (!log) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [log, onClose]);

  if (!log) return null;

  const workedList = Object.keys(log.musclesWorked || {});

  return (
    <div
      className="floating-detail-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="floating-detail-sheet"
        style={{
          maxWidth: 520,
          maxHeight: '90vh',
          background: '#050505',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Cabecera fija con botón × minimalista */}
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '18px 24px 14px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <span
            className="section-kicker"
            style={{ marginBottom: 0, letterSpacing: '0.14em', textAlign: 'left' }}
          >
            SESIÓN FINALIZADA • {log.routineTitle.toUpperCase()}
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar resumen"
            title="Guardar y cerrar (ESC)"
            className="logger-icon-btn"
            style={{ width: 32, height: 32 }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Cuerpo central desplazable (nunca corta el botón inferior) */}
        <div
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 18,
          }}
        >
          {/* Pilar 1: Tiempo total y series completadas */}
          <div
            className="tabular-nums"
            style={{
              width: '100%',
              fontSize: 12.5,
              letterSpacing: '0.14em',
              color: '#A1A1AA',
              textTransform: 'uppercase',
              paddingBottom: 14,
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {formatDuration(log.durationSec)} MIN &nbsp;•&nbsp; {log.completedSets} SERIES
            {log.prCount > 0 ? ` • ${log.prCount} PR` : ''}
          </div>

          {/* Pilar 2: Total de Kilogramos cargados (KG) */}
          <div>
            <div
              className="tabular-nums"
              style={{
                fontSize: 48,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                color: '#FFFFFF',
                lineHeight: 1,
              }}
            >
              {log.totalVolumeKg.toLocaleString('es-ES')}
            </div>
            <span
              style={{
                display: 'block',
                marginTop: 6,
                fontFamily: 'var(--font-mono)',
                fontSize: 10.5,
                letterSpacing: '0.18em',
                color: '#71717A',
              }}
            >
              KG TOTALES CARGADOS
            </span>
          </div>

          {/* Pilar 3: Mapa anatómico con iluminación selectiva de músculos trabajados */}
          <div
            style={{
              width: '100%',
              paddingTop: 14,
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span className="section-kicker" style={{ marginBottom: 0 }}>
              MÚSCULOS TRABAJADOS
            </span>

            <div style={{ width: 196, maxHeight: 260 }}>
              <FullBodyAnatomyMap mode="heatmap" musclesWorked={log.musclesWorked} />
            </div>

            {workedList.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
                {workedList.map((m) => (
                  <span
                    key={m}
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 10,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      padding: '3px 9px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: 9999,
                      color: '#FFFFFF',
                    }}
                  >
                    {m}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Pie fijo: botón Guardar y Cerrar 100% visible y clicable siempre */}
        <div
          style={{
            flexShrink: 0,
            padding: '16px 24px 20px',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            background: '#050505',
          }}
        >
          <Button3D onClick={onClose} style={{ width: '100%' }}>
            Guardar y cerrar
          </Button3D>
        </div>
      </div>
    </div>
  );
};
