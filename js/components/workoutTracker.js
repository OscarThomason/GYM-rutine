// Módulo de Entrenamiento Activo (Workout Tracker) para GYM-RUTINE
import { soundManager } from '../services/sound.js';
import { restTimer, workoutChronometer } from '../services/timer.js';
import { saveWorkoutPost, saveActiveWorkout, clearActiveWorkout } from '../services/storage.js';
import { calculateWorkoutMuscleHeatmap } from '../data/muscleMap.js';

export class WorkoutTracker {
  constructor(options = {}) {
    this.container = options.container || document.getElementById("workoutTrackerView");
    this.onFinishWorkout = options.onFinishWorkout || null;
    this.onCancelWorkout = options.onCancelWorkout || null;

    this.activeRoutine = null;
    this.currentRestSeconds = 60;
  }

  startSession(routine) {
    if (!routine) return;
    this.activeRoutine = JSON.parse(JSON.stringify(routine));

    // Asegurar que cada ejercicio tenga sus series inicializadas
    this.activeRoutine.exercises.forEach(ex => {
      if (!ex.sets || ex.sets.length === 0) {
        ex.sets = [
          { setNumber: 1, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false },
          { setNumber: 2, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false },
          { setNumber: 3, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false }
        ];
      }
    });

    saveActiveWorkout(this.activeRoutine);

    // Iniciar cronómetro de la sesión
    workoutChronometer.start(0, (elapsedSec, formatted) => {
      const timeEl = document.getElementById("workoutTimerDisplay");
      if (timeEl) timeEl.textContent = formatted;
    });

    this.render();
    soundManager.play("open");
  }

  calculateLiveStats() {
    let totalVolumeKg = 0;
    let completedSets = 0;
    let totalSets = 0;

    (this.activeRoutine.exercises || []).forEach(ex => {
      (ex.sets || []).forEach(s => {
        totalSets++;
        if (s.completed) {
          completedSets++;
          const weightNum = parseFloat(s.weight) || 0;
          const repsNum = parseInt(s.reps, 10) || 0;
          const weightInKg = s.unit === "lb" ? weightNum / 2.20462 : weightNum;
          totalVolumeKg += weightInKg * repsNum;
        }
      });
    });

    return {
      totalVolumeKg: Math.round(totalVolumeKg),
      totalVolumeLb: Math.round(totalVolumeKg * 2.20462),
      completedSets,
      totalSets
    };
  }

  updateStatsHeader() {
    const stats = this.calculateLiveStats();
    const volEl = document.getElementById("workoutVolumeDisplay");
    const setsEl = document.getElementById("workoutSetsDisplay");

    if (volEl) volEl.textContent = `${stats.totalVolumeKg.toLocaleString()} kg`;
    if (setsEl) setsEl.textContent = `${stats.completedSets}/${stats.totalSets}`;
  }

  render() {
    if (!this.container || !this.activeRoutine) return;
    const stats = this.calculateLiveStats();

    this.container.innerHTML = `
      <!-- Barra Superior Fija del Entrenamiento -->
      <div class="workout-topbar">
        <div class="workout-topbar-left">
          <button class="btn-cancel-workout" id="btnCancelWorkout" title="Cancelar o Salir">
            ✕ SALIR
          </button>
          <div class="workout-title-group">
            <span class="workout-routine-tag">RUTINA EN CURSO</span>
            <h2 class="workout-routine-title">${this.activeRoutine.title}</h2>
          </div>
        </div>

        <div class="workout-live-metrics">
          <div class="metric-pill">
            <span class="metric-icon">⏱️</span>
            <span class="metric-val" id="workoutTimerDisplay">00:00</span>
          </div>
          <div class="metric-pill">
            <span class="metric-icon">⚖️</span>
            <span class="metric-val" id="workoutVolumeDisplay">${stats.totalVolumeKg.toLocaleString()} kg</span>
          </div>
          <div class="metric-pill">
            <span class="metric-icon">✓</span>
            <span class="metric-val" id="workoutSetsDisplay">${stats.completedSets}/${stats.totalSets}</span>
          </div>
        </div>

        <button class="btn-finish-workout" id="btnFinishWorkout">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          TERMINAR RUTINA
        </button>
      </div>

      <!-- Barra Flotante del Temporizador de Descanso -->
      <div class="rest-timer-dock" id="restTimerDock">
        <div class="rest-timer-content">
          <div class="rest-timer-label">
            <span class="rest-icon">⏳</span>
            <span>DESCANSO ACTIVO:</span>
            <strong class="rest-digits" id="restTimerDigits">01:00</strong>
          </div>
          <div class="rest-timer-controls">
            <button class="btn-rest-mini" id="btnRestAdd30">+30s</button>
            <button class="btn-rest-mini" id="btnRestPause">Pausar</button>
            <button class="btn-rest-mini btn-rest-skip" id="btnRestSkip">Saltar</button>
          </div>
        </div>
      </div>

      <!-- Contenedor Principal de Ejercicios -->
      <div class="workout-body-container">
        <!-- Campo para indicar Gimnasio -->
        <div class="workout-gym-row">
          <label class="gym-label">📍 Gimnasio / Ubicación:</label>
          <input type="text" class="gym-input" id="workoutGymName" value="${this.activeRoutine.gymName || ''}" placeholder="Ej. SmartFit, Iron Temple, En Casa..." />
        </div>

        <div class="workout-exercises-list" id="workoutExercisesList">
          ${(this.activeRoutine.exercises || []).map((ex, exIdx) => {
            const orderStr = String(exIdx + 1).padStart(2, '0');
            const primaryM = (ex.primaryMuscles && ex.primaryMuscles[0]) || ex.muscleGroup || 'General';

            return `
              <div class="workout-exercise-card" data-ex-idx="${exIdx}">
                <div class="ex-card-header">
                  <div class="ex-header-left">
                    <span class="ex-order-number">#${orderStr}</span>
                    <div class="ex-thumb-mini">
                      <img src="${ex.image || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=200'}" alt="${ex.name}" />
                    </div>
                    <div>
                      <h3 class="ex-name-heading">${ex.name}</h3>
                      <div class="ex-meta-row">
                        <span class="ex-muscle-pill">${primaryM.toUpperCase()}</span>
                        <span class="ex-rest-pill">⏱️ Descanso: ${ex.restTime || 60}s</span>
                        ${ex.isSupersetWithNext ? '<span class="ex-superset-pill">🔗 COMBINADO (SUPERSET)</span>' : ''}
                      </div>
                    </div>
                  </div>

                  <div class="ex-header-right">
                    <button class="btn-toggle-video" data-ex-idx="${exIdx}" title="Ver demostración en video">
                      🎬 Video
                    </button>
                  </div>
                </div>

                <!-- Reproductor de video colapsable si tiene video -->
                ${ex.video ? `
                  <div class="ex-video-collapse" id="videoCollapse_${exIdx}" style="display: none;">
                    <div class="video-container-mini">
                      <iframe src="https://www.youtube.com/embed/${this.extractVidId(ex.video)}?autoplay=0" 
                              title="${ex.name}" frameborder="0" allowfullscreen></iframe>
                    </div>
                  </div>
                ` : ''}

                <!-- Tabla de Series del Ejercicio -->
                <div class="sets-table-wrapper">
                  <div class="sets-table-header">
                    <span class="col-set">SERIE</span>
                    <span class="col-prev">ANTERIOR</span>
                    <span class="col-weight">PESO</span>
                    <span class="col-unit">UNIDAD</span>
                    <span class="col-reps">REPS</span>
                    <span class="col-check">HECHO</span>
                  </div>

                  <div class="sets-rows-container" id="setsContainer_${exIdx}">
                    ${(ex.sets || []).map((s, sIdx) => `
                      <div class="set-row ${s.completed ? 'set-row-completed' : ''}" data-ex-idx="${exIdx}" data-set-idx="${sIdx}">
                        <div class="col-set set-number-badge">
                          <span>${s.setNumber}</span>
                        </div>

                        <div class="col-prev set-prev-val">
                          ${s.previousWeight ? `${s.previousWeight} ${s.unit}` : '-'}
                        </div>

                        <div class="col-weight">
                          <input type="number" step="0.5" class="set-input-weight" 
                                 data-ex-idx="${exIdx}" data-set-idx="${sIdx}" 
                                 value="${s.weight || 0}" />
                        </div>

                        <div class="col-unit">
                          <button type="button" class="btn-unit-toggle" data-ex-idx="${exIdx}" data-set-idx="${sIdx}">
                            ${s.unit || 'kg'}
                          </button>
                        </div>

                        <div class="col-reps">
                          <input type="number" class="set-input-reps" 
                                 data-ex-idx="${exIdx}" data-set-idx="${sIdx}" 
                                 value="${s.reps || 10}" />
                        </div>

                        <div class="col-check">
                          <button type="button" class="btn-check-set ${s.completed ? 'checked' : ''}" 
                                  data-ex-idx="${exIdx}" data-set-idx="${sIdx}" 
                                  title="Marcar serie completada">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                          </button>
                        </div>
                      </div>
                    `).join('')}
                  </div>

                  <!-- Botones para agregar o eliminar serie -->
                  <div class="sets-actions-bar">
                    <button class="btn-add-set" data-ex-idx="${exIdx}">
                      + AGREGAR SERIE
                    </button>
                    <button class="btn-remove-set" data-ex-idx="${exIdx}" ${(ex.sets || []).length <= 1 ? 'disabled' : ''}>
                      - ELIMINAR SERIE
                    </button>
                  </div>
                </div>

                <!-- Campo de Notita por Ejercicio -->
                <div class="ex-notes-field">
                  <label class="notes-field-label">Nota o sensación en este ejercicio:</label>
                  <input type="text" class="notes-field-input" data-ex-idx="${exIdx}" 
                         value="${ex.notes || ''}" 
                         placeholder="Ej. Buena congestión, aumentar peso próxima sesión, cuidar agarre..." />
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    this.setupEventListeners();
  }

  extractVidId(url) {
    if (!url) return "";
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : "";
  }

  setupEventListeners() {
    // Terminar rutina
    const btnFinish = document.getElementById("btnFinishWorkout");
    if (btnFinish) {
      btnFinish.addEventListener("click", () => this.finishWorkout());
    }

    // Cancelar rutina
    const btnCancel = document.getElementById("btnCancelWorkout");
    if (btnCancel) {
      btnCancel.addEventListener("click", () => {
        if (confirm("¿Deseas salir del entrenamiento actual? Los datos no guardados se perderán.")) {
          workoutChronometer.stop();
          restTimer.stop();
          clearActiveWorkout();
          soundManager.play("click");
          if (this.onCancelWorkout) this.onCancelWorkout();
        }
      });
    }

    // Toggle de video
    this.container.querySelectorAll(".btn-toggle-video").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const exIdx = e.currentTarget.dataset.exIdx;
        const panel = document.getElementById(`videoCollapse_${exIdx}`);
        if (panel) {
          const isOpen = panel.style.display !== "none";
          panel.style.display = isOpen ? "none" : "block";
          soundManager.play("tap");
        }
      });
    });

    // Checkmark de serie completada (palomita)
    this.container.querySelectorAll(".btn-check-set").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const exIdx = parseInt(e.currentTarget.dataset.exIdx, 10);
        const setIdx = parseInt(e.currentTarget.dataset.setIdx, 10);
        const setObj = this.activeRoutine.exercises[exIdx].sets[setIdx];

        setObj.completed = !setObj.completed;
        const rowEl = e.currentTarget.closest(".set-row");

        if (setObj.completed) {
          soundManager.play("set-complete");
          e.currentTarget.classList.add("checked");
          rowEl.classList.add("set-row-completed");

          // Activar temporizador de descanso
          const restSeconds = this.activeRoutine.exercises[exIdx].restTime || 60;
          this.triggerRestTimer(restSeconds);
        } else {
          soundManager.play("tap");
          e.currentTarget.classList.remove("checked");
          rowEl.classList.remove("set-row-completed");
        }

        saveActiveWorkout(this.activeRoutine);
        this.updateStatsHeader();
      });
    });

    // Cambiar unidad KG / LB
    this.container.querySelectorAll(".btn-unit-toggle").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const exIdx = parseInt(e.currentTarget.dataset.exIdx, 10);
        const setIdx = parseInt(e.currentTarget.dataset.setIdx, 10);
        const setObj = this.activeRoutine.exercises[exIdx].sets[setIdx];

        soundManager.play("tap");
        if (setObj.unit === "kg") {
          setObj.unit = "lb";
          setObj.weight = Math.round(setObj.weight * 2.20462 * 10) / 10;
        } else {
          setObj.unit = "kg";
          setObj.weight = Math.round((setObj.weight / 2.20462) * 10) / 10;
        }

        e.currentTarget.textContent = setObj.unit;
        const weightInput = e.currentTarget.closest(".set-row").querySelector(".set-input-weight");
        if (weightInput) weightInput.value = setObj.weight;

        saveActiveWorkout(this.activeRoutine);
        this.updateStatsHeader();
      });
    });

    // Inputs de peso y reps
    this.container.querySelectorAll(".set-input-weight").forEach(inp => {
      inp.addEventListener("change", (e) => {
        const exIdx = parseInt(e.target.dataset.exIdx, 10);
        const setIdx = parseInt(e.target.dataset.setIdx, 10);
        this.activeRoutine.exercises[exIdx].sets[setIdx].weight = parseFloat(e.target.value) || 0;
        saveActiveWorkout(this.activeRoutine);
        this.updateStatsHeader();
      });
    });

    this.container.querySelectorAll(".set-input-reps").forEach(inp => {
      inp.addEventListener("change", (e) => {
        const exIdx = parseInt(e.target.dataset.exIdx, 10);
        const setIdx = parseInt(e.target.dataset.setIdx, 10);
        this.activeRoutine.exercises[exIdx].sets[setIdx].reps = parseInt(e.target.value, 10) || 0;
        saveActiveWorkout(this.activeRoutine);
        this.updateStatsHeader();
      });
    });

    // Agregar serie
    this.container.querySelectorAll(".btn-add-set").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const exIdx = parseInt(e.currentTarget.dataset.exIdx, 10);
        const exObj = this.activeRoutine.exercises[exIdx];
        const nextSetNum = (exObj.sets || []).length + 1;
        const prevSet = exObj.sets[exObj.sets.length - 1];

        exObj.sets.push({
          setNumber: nextSetNum,
          previousWeight: prevSet?.weight || 0,
          weight: prevSet?.weight || 20,
          unit: prevSet?.unit || "kg",
          reps: prevSet?.reps || 10,
          completed: false
        });

        soundManager.play("click");
        saveActiveWorkout(this.activeRoutine);
        this.render();
      });
    });

    // Eliminar serie
    this.container.querySelectorAll(".btn-remove-set").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const exIdx = parseInt(e.currentTarget.dataset.exIdx, 10);
        const exObj = this.activeRoutine.exercises[exIdx];
        if (exObj.sets && exObj.sets.length > 1) {
          exObj.sets.pop();
          soundManager.play("click");
          saveActiveWorkout(this.activeRoutine);
          this.render();
        }
      });
    });

    // Notas de ejercicio
    this.container.querySelectorAll(".notes-field-input").forEach(inp => {
      inp.addEventListener("change", (e) => {
        const exIdx = parseInt(e.target.dataset.exIdx, 10);
        this.activeRoutine.exercises[exIdx].notes = e.target.value;
        saveActiveWorkout(this.activeRoutine);
      });
    });

    // Gimnasio
    const gymInput = document.getElementById("workoutGymName");
    if (gymInput) {
      gymInput.addEventListener("change", (e) => {
        this.activeRoutine.gymName = e.target.value;
        saveActiveWorkout(this.activeRoutine);
      });
    }

    // Controles del temporizador de descanso
    const btnRestAdd30 = document.getElementById("btnRestAdd30");
    const btnRestPause = document.getElementById("btnRestPause");
    const btnRestSkip = document.getElementById("btnRestSkip");

    if (btnRestAdd30) {
      btnRestAdd30.addEventListener("click", () => {
        soundManager.play("tap");
        restTimer.addSeconds(30);
      });
    }

    if (btnRestPause) {
      btnRestPause.addEventListener("click", () => {
        soundManager.play("tap");
        if (restTimer.isRunning) {
          restTimer.pause();
          btnRestPause.textContent = "Reanudar";
        } else {
          restTimer.resume();
          btnRestPause.textContent = "Pausar";
        }
      });
    }

    if (btnRestSkip) {
      btnRestSkip.addEventListener("click", () => {
        soundManager.play("tap");
        restTimer.stop();
        const dock = document.getElementById("restTimerDock");
        if (dock) dock.classList.remove("active");
      });
    }
  }

  triggerRestTimer(seconds) {
    const dock = document.getElementById("restTimerDock");
    const digits = document.getElementById("restTimerDigits");
    if (dock) dock.classList.add("active");

    restTimer.start(seconds, (remSec) => {
      if (digits) digits.textContent = restTimer.formatTime(remSec);
    }, () => {
      if (dock) dock.classList.remove("active");
    });
  }

  finishWorkout() {
    workoutChronometer.stop();
    restTimer.stop();
    const elapsedSeconds = workoutChronometer.getElapsed() || 60;
    const stats = this.calculateLiveStats();
    const gymName = document.getElementById("workoutGymName")?.value || this.activeRoutine.gymName || "Gimnasio";

    // Calcular mapa de calor de músculos trabajados
    const heatmap = calculateWorkoutMuscleHeatmap(this.activeRoutine);

    // Resumen detallado de los ejercicios realizados
    const exercisesSummary = (this.activeRoutine.exercises || []).map(ex => {
      const completedSets = (ex.sets || []).filter(s => s.completed);
      let bestWeight = "-";
      if (completedSets.length > 0) {
        const maxSet = completedSets.reduce((prev, curr) => (curr.weight > prev.weight ? curr : prev), completedSets[0]);
        bestWeight = `${maxSet.weight} ${maxSet.unit} x ${maxSet.reps} reps`;
      }

      return {
        name: ex.name,
        setsCompleted: completedSets.length,
        totalSets: (ex.sets || []).length,
        bestWeight: bestWeight,
        notes: ex.notes || "",
        sets: ex.sets
      };
    });

    // Generar la publicación para el Perfil
    const now = new Date();
    const workoutPost = {
      id: `post_${Date.now()}`,
      routineId: this.activeRoutine.id,
      routineTitle: this.activeRoutine.title,
      gymName: gymName,
      date: now.toISOString(),
      durationSeconds: elapsedSeconds,
      formattedDuration: workoutChronometer.format(elapsedSeconds),
      totalVolumeKg: stats.totalVolumeKg,
      totalVolumeLb: stats.totalVolumeLb,
      completedSetsCount: stats.completedSets,
      totalSetsCount: stats.totalSets,
      heatmap: heatmap,
      exercisesSummary: exercisesSummary
    };

    saveWorkoutPost(workoutPost);
    clearActiveWorkout();
    soundManager.play("set-complete");

    if (this.onFinishWorkout) {
      this.onFinishWorkout(workoutPost);
    }
  }
}
