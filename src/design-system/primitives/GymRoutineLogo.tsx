import React from 'react';

export interface GymRoutineLogoProps {
  className?: string;
  size?: number;
  style?: React.CSSProperties;
}

export const GymRoutineLogo: React.FC<GymRoutineLogoProps> = ({
  className = 'w-8 h-8 text-white',
  size,
  style,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    className={`gym-routine-logo ${className}`.trim()}
    style={style}
    aria-label="GYM-RUTINE"
  >
    <rect x="3" y="9" width="3.5" height="14" rx="1.5" fill="currentColor" />
    <rect x="25.5" y="9" width="3.5" height="14" rx="1.5" fill="currentColor" />
    <rect x="1" y="14.5" width="2" height="3" rx="1" fill="currentColor" />
    <rect x="29" y="14.5" width="2" height="3" rx="1" fill="currentColor" />
    <rect x="10" y="10" width="12" height="2.4" rx="1.2" fill="currentColor" />
    <rect x="10" y="14.8" width="12" height="2.4" rx="1.2" fill="currentColor" />
    <rect x="10" y="19.6" width="8" height="2.4" rx="1.2" fill="currentColor" />
  </svg>
);
