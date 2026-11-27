// Sistema de sonido híbrido de GYM-RUTINE (Web Audio API procedural + Audio Assets)
import { getSettings, saveSettings } from './storage.js';

class SoundManager {
  constructor() {
    const settings = getSettings();
    this.enabled = settings.soundEnabled !== false;
    this.audioCtx = null;
    this.canvas = null;
    this.ctx = null;
    this.animId = null;

    // Sonidos pregrabados (con fallback automático a sintetizador Web Audio)
    this.soundUrls = {
      click: "https://assets.codepen.io/7558/glitch-fx-001.mp3",
      open: "https://assets.codepen.io/7558/click-glitch-001.mp3",
      close: "https://assets.codepen.io/7558/click-glitch-001.mp3",
      "zoom-in": "https://assets.codepen.io/7558/whoosh-fx-001.mp3",
      "zoom-out": "https://assets.codepen.io/7558/whoosh-fx-001.mp3"
    };

    this.audioElements = {};
    this.initAudioElements();
  }

  initAudioElements() {
    for (const [name, url] of Object.entries(this.soundUrls)) {
      try {
        const audio = new Audio(url);
        audio.preload = "auto";
        audio.volume = 0.25;
        this.audioElements[name] = audio;
      } catch (e) {
        // Silencioso
      }
    }
  }

  getAudioContext() {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  // Generador de sonidos procedurales ultra limpios con Web Audio API
  playSynthesized(type) {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === 'click' || type === 'tap') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'set-complete') {
      // Doble chime armónico triunfal
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc2.frequency.setValueAtTime(880, now + 0.08); // A5

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + 0.25);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.45);
    } else if (type === 'timer-beep') {
      // Beep corto de cuenta regresiva
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, now); // E5
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'timer-finished') {
      // Acorde suave de finalización de descanso
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.18, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + 0.9);
      });
    } else if (type === 'whoosh' || type === 'zoom-in' || type === 'zoom-out') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const startF = type === 'zoom-in' ? 200 : 500;
      const endF = type === 'zoom-in' ? 600 : 180;
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(endF, now + 0.18);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  play(soundName) {
    if (!this.enabled) return;

    // Intentar reproducir sonido de archivo
    const audio = this.audioElements[soundName];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {
        // Fallback procedural automático
        this.playSynthesized(soundName);
      });
    } else {
      this.playSynthesized(soundName);
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    const settings = getSettings();
    settings.soundEnabled = this.enabled;
    saveSettings(settings);

    const toggleBtn = document.getElementById("soundToggle");
    if (toggleBtn) {
      toggleBtn.classList.toggle("active", this.enabled);
    }

    if (this.enabled) {
      this.play("click");
    }
    return this.enabled;
  }

  // Inicialización de la animación del canvas de onda de sonido (idéntico al diseño del usuario)
  initSoundWave(canvasId = "soundWaveCanvas") {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext("2d");
    const width = 32;
    const height = 16;
    const centerY = Math.floor(height / 2);
    let startTime = Date.now();
    let currentAmplitude = this.enabled ? 1 : 0;

    const interpolateColor = (color1, color2, factor) => {
      const r1 = parseInt(color1.substring(1, 3), 16);
      const g1 = parseInt(color1.substring(3, 5), 16);
      const b1 = parseInt(color1.substring(5, 7), 16);
      const r2 = parseInt(color2.substring(1, 3), 16);
      const g2 = parseInt(color2.substring(3, 5), 16);
      const b2 = parseInt(color2.substring(5, 7), 16);
      const r = Math.round(r1 + factor * (r2 - r1)).toString(16).padStart(2, "0");
      const g = Math.round(g1 + factor * (g2 - g1)).toString(16).padStart(2, "0");
      const b = Math.round(b1 + factor * (b2 - b1)).toString(16).padStart(2, "0");
      return `#${r}${g}${b}`;
    };

    const animate = () => {
      const targetAmplitude = this.enabled ? 1 : 0;
      currentAmplitude += (targetAmplitude - currentAmplitude) * 0.08;
      this.ctx.clearRect(0, 0, width, height);
      const time = (Date.now() - startTime) / 1000;
      const muteFactor = 1 - currentAmplitude;
      const primaryColor = "#2C1B14";
      const accentColor = "#A64B23";
      const muteColor = "#555555";

      if (!this.enabled && currentAmplitude < 0.01) {
        this.ctx.fillStyle = muteColor;
        this.ctx.fillRect(0, centerY, width, 2);
      } else {
        this.ctx.fillStyle = interpolateColor(primaryColor, muteColor, muteFactor);
        for (let i = 0; i < width; i++) {
          const x = i - width / 2;
          const e = Math.exp((-x * x) / 50);
          const y = centerY + Math.cos(x * 0.4 - time * 8) * e * height * 0.35 * currentAmplitude;
          this.ctx.fillRect(i, Math.round(y), 1, 2);
        }
        this.ctx.fillStyle = interpolateColor(accentColor, muteColor, muteFactor);
        for (let i = 0; i < width; i++) {
          const x = i - width / 2;
          const e = Math.exp((-x * x) / 80);
          const y = centerY + Math.cos(x * 0.3 - time * 5) * e * height * 0.25 * currentAmplitude;
          this.ctx.fillRect(i, Math.round(y), 1, 2);
        }
      }
      this.animId = requestAnimationFrame(animate);
    };

    if (this.animId) cancelAnimationFrame(this.animId);
    animate();
  }
}

export const soundManager = new SoundManager();
