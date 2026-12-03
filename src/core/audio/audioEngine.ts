// Motor Web Audio API Sintetizado para GYM-RUTINE
// Tonos minimalistas limpios generados por síntesis pura sin archivos externos

export type AudioCue =
  | 'click'
  | 'setComplete'
  | 'prAchieved'
  | 'restTick'
  | 'restDone'
  | 'sessionStart'
  | 'sessionComplete';

class MinimalAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  constructor() {
    try {
      const saved = localStorage.getItem('gym_rutine_audio_enabled');
      if (saved !== null) this.enabled = saved === 'true';
    } catch {
      this.enabled = true;
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem('gym_rutine_audio_enabled', String(this.enabled));
    } catch {
      // Ignorar errores de cuota
    }
    if (this.enabled) {
      this.play('click');
    }
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    durationSec: number,
    volume: number,
    type: OscillatorType = 'sine',
    delaySec = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public play(cue: AudioCue): void {
    if (!this.enabled) return;

    switch (cue) {
      case 'click':
        this.tone(620, 0.045, 0.035, 'triangle');
        break;
      case 'setComplete':
        this.tone(523.25, 0.09, 0.06, 'sine', 0);
        this.tone(783.99, 0.14, 0.065, 'sine', 0.07);
        break;
      case 'prAchieved':
        this.tone(587.33, 0.09, 0.065, 'sine', 0);
        this.tone(880.0, 0.11, 0.07, 'sine', 0.08);
        this.tone(1174.66, 0.22, 0.075, 'sine', 0.16);
        break;
      case 'restTick':
        this.tone(440, 0.04, 0.03, 'sine');
        break;
      case 'restDone':
        this.tone(659.25, 0.12, 0.075, 'sine', 0);
        this.tone(659.25, 0.12, 0.075, 'sine', 0.16);
        this.tone(987.77, 0.28, 0.08, 'sine', 0.32);
        break;
      case 'sessionStart':
        this.tone(392.0, 0.1, 0.055, 'triangle', 0);
        this.tone(523.25, 0.16, 0.065, 'sine', 0.08);
        break;
      case 'sessionComplete':
        this.tone(440.0, 0.12, 0.06, 'sine', 0);
        this.tone(554.37, 0.12, 0.06, 'sine', 0.1);
        this.tone(659.25, 0.14, 0.065, 'sine', 0.2);
        this.tone(880.0, 0.32, 0.075, 'sine', 0.32);
        break;
    }
  }
}

export const audioEngine = new MinimalAudioEngine();
