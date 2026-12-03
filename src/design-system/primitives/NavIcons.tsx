import React from 'react';

export interface NavIconProps {
  active?: boolean;
  className?: string;
}

/** 01. Mis Rutinas (Cuadrícula arquitectónica con bloque activo) */
export const RoutinesNavIcon: React.FC<NavIconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`arch-nav-svg ${className}`.trim()}
  >
    <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
    <rect
      x="13.5"
      y="13.5"
      width="7.5"
      height="7.5"
      rx="2"
      fill="currentColor"
      fillOpacity={active ? '0.32' : '0.2'}
    />
  </svg>
);

/** 02. Nueva Rutina (Cápsula minimalista con cruz de precisión) */
export const CreateRoutineNavIcon: React.FC<NavIconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`arch-nav-svg ${className}`.trim()}
  >
    <rect
      x="3"
      y="3"
      width="18"
      height="18"
      rx="5"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? '0.14' : undefined}
    />
    <path d="M12 8v8" />
    <path d="M8 12h8" />
  </svg>
);

/** 03. Catálogo de Ejercicios (Biblioteca / Archivo de movimientos) */
export const CatalogNavIcon: React.FC<NavIconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`arch-nav-svg ${className}`.trim()}
  >
    <path d="M4 6h16" />
    <path d="M4 12h16" />
    <path d="M4 18h10" />
    <circle
      cx="18.5"
      cy="18"
      r="2"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? '0.3' : undefined}
    />
  </svg>
);

/** 04. Historia y Rachas (Calendario minimalista con marca de sesión) */
export const HistoryNavIcon: React.FC<NavIconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`arch-nav-svg ${className}`.trim()}
  >
    <rect
      x="3"
      y="4.5"
      width="18"
      height="16.5"
      rx="3"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? '0.1' : undefined}
    />
    <path d="M8 2.5v4" />
    <path d="M16 2.5v4" />
    <path d="M3 9.5h18" />
    <circle cx="12" cy="15" r="1.5" fill="currentColor" />
  </svg>
);

/** 05. Perfil Biométrico (Silueta atlética geométrica) */
export const ProfileNavIcon: React.FC<NavIconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`arch-nav-svg ${className}`.trim()}
  >
    <circle
      cx="12"
      cy="8"
      r="3.75"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? '0.2' : undefined}
    />
    <path d="M5 19.5c1.5-3.2 4-4.75 7-4.75s5.5 1.55 7 4.75" />
  </svg>
);
