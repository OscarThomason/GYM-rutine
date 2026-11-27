// Gestión de temporizadores de descanso y cronómetro de rutina
import { soundManager } from './sound.js';

class RestTimer {
  constructor() {
    this.remainingSeconds = 0;
    this.totalSeconds = 60;
    this.interval = null;
    this.isRunning = false;
    this.callbacks = {
      onTick: null,
      onComplete: null,
      onStart: null,
      onStop: null
    };
  }

  start(seconds, onTick = null, onComplete = null) {
    this.stop();
    this.totalSeconds = seconds || 60;
    this.remainingSeconds = this.totalSeconds;
    this.callbacks.onTick = onTick;
    this.callbacks.onComplete = onComplete;
    this.isRunning = true;

    if (this.callbacks.onStart) this.callbacks.onStart(this.remainingSeconds);
    if (this.callbacks.onTick) this.callbacks.onTick(this.remainingSeconds, this.totalSeconds);

    this.interval = setInterval(() => {
      this.remainingSeconds--;

      if (this.remainingSeconds <= 3 && this.remainingSeconds > 0) {
        soundManager.play('timer-beep');
      }

      if (this.callbacks.onTick) {
        this.callbacks.onTick(this.remainingSeconds, this.totalSeconds);
      }

      if (this.remainingSeconds <= 0) {
        this.complete();
      }
    }, 1000);
  }

  addSeconds(extra) {
    if (!this.isRunning) return;
    this.remainingSeconds += extra;
    this.totalSeconds += extra;
    if (this.callbacks.onTick) {
      this.callbacks.onTick(this.remainingSeconds, this.totalSeconds);
    }
  }

  pause() {
    if (!this.isRunning) return;
    clearInterval(this.interval);
    this.isRunning = false;
  }

  resume() {
    if (this.isRunning || this.remainingSeconds <= 0) return;
    this.isRunning = true;
    this.interval = setInterval(() => {
      this.remainingSeconds--;
      if (this.remainingSeconds <= 3 && this.remainingSeconds > 0) {
        soundManager.play('timer-beep');
      }
      if (this.callbacks.onTick) {
        this.callbacks.onTick(this.remainingSeconds, this.totalSeconds);
      }
      if (this.remainingSeconds <= 0) {
        this.complete();
      }
    }, 1000);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.isRunning = false;
    this.remainingSeconds = 0;
    if (this.callbacks.onStop) this.callbacks.onStop();
  }

  complete() {
    this.stop();
    soundManager.play('timer-finished');
    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }
    if (this.callbacks.onComplete) {
      this.callbacks.onComplete();
    }
  }

  formatTime(totalSecs = this.remainingSeconds) {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
}

class WorkoutChronometer {
  constructor() {
    this.startTime = null;
    this.elapsedSeconds = 0;
    this.interval = null;
    this.onTick = null;
  }

  start(initialSeconds = 0, onTick = null) {
    this.stop();
    this.elapsedSeconds = initialSeconds;
    this.onTick = onTick;
    this.startTime = Date.now() - initialSeconds * 1000;

    this.interval = setInterval(() => {
      this.elapsedSeconds = Math.floor((Date.now() - this.startTime) / 1000);
      if (this.onTick) this.onTick(this.elapsedSeconds, this.format(this.elapsedSeconds));
    }, 1000);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  getElapsed() {
    return this.elapsedSeconds;
  }

  format(seconds = this.elapsedSeconds) {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}h ${mins.toString().padStart(2, '0')}m ${secs.toString().padStart(2, '0')}s`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}

export const restTimer = new RestTimer();
export const workoutChronometer = new WorkoutChronometer();
