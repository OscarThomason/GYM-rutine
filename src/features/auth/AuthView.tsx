import React, { useState, useRef } from 'react';
import { useAuth } from '../../store/AuthContext';
import {
  Button3D,
  GymRoutineLogo,
  HairlineInput,
  IconCamera,
  IconGoogle,
} from '../../design-system/primitives';
import { audioEngine } from '../../core/audio/audioEngine';
import { compressImageFile, getInitials } from '../../core/storage/imageUtils';

export const AuthView: React.FC = () => {
  const { login, register, loginWithGoogle, savedGoogleAccounts } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [googleSheetOpen, setGoogleSheetOpen] = useState(false);

  // Acceso tradicional
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Flujo Google / Gmail
  const [gmailAddress, setGmailAddress] = useState('');
  const [gmailName, setGmailName] = useState('');
  const [gmailAvatar, setGmailAvatar] = useState<string | null>(null);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const avatarFileRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    audioEngine.play('click');

    const result =
      mode === 'login'
        ? login(username, password)
        : register(username, password, displayName);

    if (!result.ok) {
      setError(result.error || 'No se pudo iniciar sesión.');
    }
  };

  const handleGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGmailError(null);
    audioEngine.play('setComplete');

    const result = loginWithGoogle({
      email: gmailAddress,
      displayName: gmailName,
      avatarUrl: gmailAvatar,
    });

    if (!result.ok) {
      setGmailError(result.error || 'No se pudo vincular tu cuenta de Google.');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 320, 320, 0.85);
      setGmailAvatar(dataUrl);
      audioEngine.play('click');
    } catch {
      setGmailError('No se pudo procesar la foto seleccionada.');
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
            {googleSheetOpen
              ? 'CUENTA DE GOOGLE / GMAIL'
              : mode === 'login'
              ? 'ACCESO DE ATLETA'
              : 'NUEVA CUENTA'}
          </span>
        </div>

        {!googleSheetOpen ? (
          <>
            {/* Botón protagonista monocromático: Continuar con Google / Gmail */}
            <button
              type="button"
              className="auth-google-btn"
              onClick={() => {
                audioEngine.play('click');
                setError(null);
                setGmailError(null);
                setGoogleSheetOpen(true);
              }}
            >
              <IconGoogle size={16} />
              <span>Continuar con Google / Gmail</span>
            </button>

            <div className="auth-divider">
              <span>O CON CORREO Y CONTRASEÑA</span>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <HairlineInput
                id="auth-username"
                label="Correo o usuario"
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
                <Button3D type="submit" style={{ width: '100%' }}>
                  {mode === 'login' ? 'Entrar' : 'Crear cuenta'}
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
          </>
        ) : (
          /* Panel monocromático de vinculación / selección de cuenta Gmail */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {savedGoogleAccounts.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span className="section-kicker" style={{ marginBottom: 2 }}>
                  CUENTAS GMAIL GUARDADAS
                </span>
                {savedGoogleAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    className="auth-saved-google-row"
                    onClick={() => {
                      audioEngine.play('setComplete');
                      loginWithGoogle({
                        email: acc.email || `${acc.username}@gmail.com`,
                        displayName: acc.displayName,
                        avatarUrl: acc.avatarUrl ?? null,
                      });
                    }}
                  >
                    <div className="auth-saved-avatar">
                      {acc.avatarUrl ? (
                        <img src={acc.avatarUrl} alt={acc.displayName} />
                      ) : (
                        <span>{getInitials(acc.displayName)}</span>
                      )}
                    </div>
                    <div style={{ textAlign: 'left', minWidth: 0, flex: 1 }}>
                      <div className="auth-saved-name">{acc.displayName}</div>
                      <div className="auth-saved-email">{acc.email || `${acc.username}@gmail.com`}</div>
                    </div>
                    <IconGoogle size={14} />
                  </button>
                ))}
                <div className="auth-divider" style={{ margin: '6px 0' }}>
                  <span>USAR OTRA CUENTA GMAIL</span>
                </div>
              </div>
            )}

            <form onSubmit={handleGoogleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <button
                  type="button"
                  className="auth-avatar-picker"
                  onClick={() => avatarFileRef.current?.click()}
                  title="Subir foto de perfil (opcional)"
                >
                  {gmailAvatar ? (
                    <img src={gmailAvatar} alt="Vista previa" />
                  ) : (
                    <IconCamera size={18} />
                  )}
                </button>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#F4F4F5' }}>
                    Foto de perfil (opcional)
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#71717A', marginTop: 2 }}>
                    Se sincroniza con tu perfil de atleta y podrás cambiarla después.
                  </div>
                </div>
                <input
                  ref={avatarFileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleAvatarUpload}
                />
              </div>

              <HairlineInput
                id="google-email"
                label="Correo Gmail"
                type="email"
                placeholder="nombre@gmail.com"
                value={gmailAddress}
                onChange={(e) => setGmailAddress(e.target.value)}
                required
              />

              <HairlineInput
                id="google-name"
                label="Nombre del atleta"
                type="text"
                placeholder="Ej. Carlos Mendoza"
                value={gmailName}
                onChange={(e) => setGmailName(e.target.value)}
              />

              {gmailError && <div className="auth-error-line">{gmailError}</div>}

              <button type="submit" className="auth-google-btn" style={{ marginTop: 4 }}>
                <IconGoogle size={15} />
                <span>Acceder con Gmail</span>
              </button>
            </form>

            <div className="auth-footer-switch" style={{ marginTop: 8 }}>
              <span>¿Prefieres acceso clásico?</span>
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => {
                  audioEngine.play('click');
                  setGoogleSheetOpen(false);
                }}
              >
                Volver
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
