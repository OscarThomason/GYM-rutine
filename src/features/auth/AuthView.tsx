import React, { useState } from 'react';
import { useAuth } from '../../store/AuthContext';
import {
  Button3D,
  GymRoutineLogo,
  HairlineInput,
  IconGoogle,
} from '../../design-system/primitives';
import { audioEngine } from '../../core/audio/audioEngine';

export const AuthView: React.FC = () => {
  const { login, register, loginWithGoogle } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'google' | 'form' | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setBusy('google');
    audioEngine.play('click');

    const result = await loginWithGoogle();
    setBusy(null);
    if (!result.ok) {
      setError(result.error || 'No se pudo iniciar sesión con Google.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy('form');
    audioEngine.play('click');

    const result =
      mode === 'login'
        ? await login(username, password)
        : await register(username, password, displayName);

    setBusy(null);
    if (!result.ok) {
      setError(result.error || 'No se pudo iniciar sesión.');
    }
  };

  return (
    <div className="auth-stage">
      <div className="auth-card">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 30 }}>
          <GymRoutineLogo className="w-12 h-12 text-white gym-logo-auth" />
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: '0.16em',
              color: '#FFFFFF',
              marginBottom: 6,
            }}
          >
            GYM-RUTINE
          </h1>
          <span
            className="section-kicker"
            style={{ marginBottom: 0, letterSpacing: '0.18em' }}
          >
            {mode === 'login' ? 'ACCESO DE ATLETA • NUBE' : 'NUEVA CUENTA'}
          </span>
        </div>

        {/* Botón protagonista monocromático: Firebase Google Auth */}
        <button
          type="button"
          className="auth-google-btn"
          disabled={busy !== null}
          onClick={handleGoogleSignIn}
        >
          <IconGoogle size={16} />
          <span>{busy === 'google' ? 'Conectando con Google...' : 'Continuar con Google / Gmail'}</span>
        </button>

        <div className="auth-divider">
          <span>O CON CORREO Y CONTRASEÑA</span>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <HairlineInput
            id="auth-username"
            label="Correo electrónico o usuario"
            type="text"
            autoComplete="username"
            placeholder="tu_correo@gmail.com"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          {mode === 'register' && (
            <HairlineInput
              id="auth-display"
              label="Nombre visible"
              type="text"
              placeholder="Ej. Alex"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          )}

          <HairlineInput
            id="auth-password"
            label="Contraseña"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <div className="auth-error-line">{error}</div>}

          <div style={{ marginTop: 6 }}>
            <Button3D type="submit" disabled={busy !== null} style={{ width: '100%' }}>
              {busy === 'form'
                ? 'Validando...'
                : mode === 'login'
                ? 'Entrar'
                : 'Crear cuenta'}
            </Button3D>
          </div>
        </form>

        <div className="auth-footer-switch">
          <span>{mode === 'login' ? '¿Primera vez?' : '¿Ya tienes cuenta?'}</span>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode(mode === 'login' ? 'register' : 'login');
            }}
            className="auth-link-btn"
          >
            {mode === 'login' ? 'Crear cuenta' : 'Iniciar sesión'}
          </button>
        </div>
      </div>
    </div>
  );
};
