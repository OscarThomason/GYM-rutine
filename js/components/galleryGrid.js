// Componente de Lienzo Full-Bleed & Mosaico Collage Multinivel (Imagen 2)
import { soundManager } from '../services/sound.js';
import { ExerciseFigure } from './exerciseFigure.js';

export class EditorialCollage {
  constructor(options = {}) {
    this.viewport = document.getElementById("collageViewport");
    this.wrapper = document.getElementById("collageCanvasWrapper");
    this.grid = document.getElementById("collageGrid");

    this.onSelectRoutine = options.onSelectRoutine || null;
    this.onSelectExercise = options.onSelectExercise || null;
    this.onCreateRoutine = options.onCreateRoutine || null;

    this.currentLevel = 1; // 1: Mosaico de Rutinas | 2: Mosaico de Ejercicios
    this.currentZoom = 0.6;
    this.activeRoutine = null;
    this.currentExerciseIndex = 0;

    this.routines = [];
    this.exercises = [];

    // Estado de arrastre manual
    this.isDragging = false;
    this.startX = 0;
    this.startY = 0;
    this.currentX = 0;
    this.currentY = 0;

    this.setupEvents();
  }

  // ----------------------------------------------------
  // NIVEL 1: MOSAICO DE RUTINAS GUARDADAS
  // ----------------------------------------------------
  renderRoutines(routines) {
    this.currentLevel = 1;
    this.routines = routines;
    if (!this.grid) return;

    this.grid.innerHTML = "";
    this.grid.className = "collage-grid zoom-density-normal";

    // Recuadros de Rutinas
    this.routines.forEach((routine, index) => {
      const tile = document.createElement("div");
      tile.className = "collage-tile";
      tile.dataset.id = routine.id;

      const orderStr = String(index + 1).padStart(2, '0');
      const totalEx = (routine.exercises || []).length;
      const totalSets = (routine.exercises || []).reduce((acc, ex) => acc + (ex.sets || []).length, 0);
      const estMinutes = Math.round(totalSets * 2.5);
      const bgImg = routine.coverImage || routine.exercises?.[0]?.image || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=900';

      tile.innerHTML = `
        <img src="${bgImg}" alt="${routine.title}" class="tile-bg-image" loading="lazy" />
        <div class="tile-gradient-overlay"></div>

        <div class="tile-header-row">
          <span class="tile-index-badge">${orderStr}</span>
          <span class="tile-tag-badge">${routine.category || 'Rutina'}</span>
        </div>

        <div class="tile-footer-content">
          <h3 class="tile-title">${routine.title}</h3>
          <div class="tile-meta-line">
            <span>${totalEx} ejercicios</span>
            <span>•</span>
            <span>~${estMinutes} min</span>
          </div>
          <span class="tile-hover-indicator">Ver rutina →</span>
        </div>
      `;

      tile.addEventListener("click", () => {
        soundManager.play("open");
        if (this.onSelectRoutine) {
          this.onSelectRoutine(routine);
        }
      });

      this.grid.appendChild(tile);
    });

    // Recuadro Especial: Nueva Rutina (Limpio y sin duplicidad de +)
    const createTile = document.createElement("div");
    createTile.className = "collage-tile tile-create-routine";
    createTile.innerHTML = `
      <div class="create-icon-circle">+</div>
      <div class="create-title">Nueva Rutina</div>
      <p class="create-desc">Diseñar programa personalizado</p>
    `;
    createTile.addEventListener("click", () => {
      soundManager.play("click");
      if (this.onCreateRoutine) {
        this.onCreateRoutine();
      }
    });
    this.grid.appendChild(createTile);

    this.resetCanvasPosition();
  }

  // ----------------------------------------------------
  // NIVEL 2: MOSAICO DE EJERCICIOS DE LA RUTINA ACTIVA
  // ----------------------------------------------------
  renderExercises(routine, currentExIndex = 0) {
    this.currentLevel = 2;
    this.activeRoutine = routine;
    this.currentExerciseIndex = currentExIndex;
    this.exercises = routine.exercises || [];

    if (!this.grid) return;
    this.grid.innerHTML = "";
    this.grid.className = "collage-grid zoom-density-normal";

    this.exercises.forEach((ex, index) => {
      const tile = document.createElement("div");
      tile.className = "collage-tile";
      tile.dataset.index = index;

      const orderStr = String(index + 1).padStart(2, '0');

      if (ex.isSuperserie) {
        // Bloque de Superserie (01A + 01B) con Monigotes Vectoriales
        const nameA = ex.exerciseA?.name_es || ex.exerciseA?.name || "Ejercicio A";
        const nameB = ex.exerciseB?.name_es || ex.exerciseB?.name || "Ejercicio B";
        const figA = ExerciseFigure.getDataUri(ex.exerciseA);
        const figB = ExerciseFigure.getDataUri(ex.exerciseB);
        const imgA = ex.exerciseA?.image || figA;
        const imgB = ex.exerciseB?.image || figB;

        const setsA = ex.exerciseA?.sets || [];
        const setsB = ex.exerciseB?.sets || [];
        const isCompletedA = setsA.length > 0 && setsA.every(s => s.completed);
        const isCompletedB = setsB.length > 0 && setsB.every(s => s.completed);
        const isCompleted = isCompletedA && isCompletedB;
        const isCurrentTurn = index === this.currentExerciseIndex && !isCompleted;

        if (isCurrentTurn) {
          tile.classList.add("tile-exercise-active");
        } else if (isCompleted) {
          tile.classList.add("tile-exercise-completed");
        }

        tile.innerHTML = `
          <div class="tile-dual-images">
            <img src="${imgA}" alt="${nameA}" class="tile-dual-half-img" loading="lazy" onerror="this.onerror=null; this.src='${figA}';" />
            <img src="${imgB}" alt="${nameB}" class="tile-dual-half-img" loading="lazy" onerror="this.onerror=null; this.src='${figB}';" />
          </div>
          <div class="tile-gradient-overlay"></div>

          <div class="tile-header-row">
            <span class="tile-index-badge">${orderStr}</span>
            <span class="tile-tag-badge tile-badge-superserie-monochrome">SUPERSERIE</span>
            ${isCurrentTurn ? '<span class="active-turn-flag">En turno</span>' : ''}
          </div>

          <div class="tile-footer-content">
            <h3 class="tile-title tile-title-superserie">${nameA} <span class="superserie-plus">+</span> ${nameB}</h3>
            <div class="tile-meta-line">
              <span class="meta-prescription">${setsA.length || 3} RONDAS • SIN DESCANSO</span>
              <span>•</span>
              <span class="meta-rest">${ex.restTime || 90}s desc</span>
            </div>
            <span class="tile-hover-indicator">${isCompleted ? 'Ver registro →' : 'Registrar superserie →'}</span>
          </div>

          ${isCompleted ? `
            <div class="completed-check-overlay">
              <div class="check-circle-icon">✓</div>
              <span class="completed-summary-text">SUPERSERIE COMPLETADA</span>
            </div>
          ` : ''}
        `;
      } else {
        // Ejercicio Individual Regular con Monigote Vectorial
        const primaryM = (ex.primaryMuscles && ex.primaryMuscles[0]) || ex.muscleGroup || 'General';
        const setsCount = (ex.sets || []).length;
        const repsVal = ex.sets?.[0]?.reps || 10;
        const weightVal = ex.sets?.[0]?.weight || 0;
        const weightUnit = ex.sets?.[0]?.unit || 'kg';
        const weightText = weightVal > 0 ? ` • ${weightVal} ${weightUnit.toUpperCase()}` : '';
        const targetStr = `${setsCount} SERIES × ${repsVal} REPS${weightText}`;

        const isCompleted = (ex.sets || []).length > 0 && ex.sets.every(s => s.completed);
        const isCurrentTurn = index === this.currentExerciseIndex && !isCompleted;

        if (isCurrentTurn) {
          tile.classList.add("tile-exercise-active");
        } else if (isCompleted) {
          tile.classList.add("tile-exercise-completed");
        }

        let bestWeightStr = "";
        if (isCompleted) {
          const completedSets = ex.sets.filter(s => s.completed);
          if (completedSets.length > 0) {
            const maxS = completedSets.reduce((prev, curr) => (curr.weight > prev.weight ? curr : prev), completedSets[0]);
            bestWeightStr = `${maxS.weight} ${maxS.unit} × ${maxS.reps} reps`;
          }
        }

        const figureUri = ExerciseFigure.getDataUri(ex);
        const imgSrc = ex.image || figureUri;

        tile.innerHTML = `
          <img src="${imgSrc}" alt="${ex.name}" class="tile-bg-image" loading="lazy" onerror="this.onerror=null; this.src='${figureUri}';" />
          <div class="tile-gradient-overlay"></div>

          <div class="tile-header-row">
            <span class="tile-index-badge">${orderStr}</span>
            <span class="tile-tag-badge">${primaryM}</span>
            ${isCurrentTurn ? '<span class="active-turn-flag">En turno</span>' : ''}
          </div>

          <div class="tile-footer-content">
            <h3 class="tile-title">${ex.name_es || ex.name}</h3>
            <div class="tile-meta-line">
              <span class="meta-prescription">${targetStr}</span>
              <span>•</span>
              <span class="meta-rest">${ex.restTime || 60}s desc</span>
            </div>
            <span class="tile-hover-indicator">${isCompleted ? 'Ver registro →' : 'Registrar series →'}</span>
          </div>

          ${isCompleted ? `
            <div class="completed-check-overlay">
              <div class="check-circle-icon">✓</div>
              <span class="completed-summary-text">${bestWeightStr || 'COMPLETADO'}</span>
            </div>
          ` : ''}
        `;
      }

      tile.addEventListener("click", () => {
        soundManager.play("open");
        if (this.onSelectExercise) {
          this.onSelectExercise(ex, index);
        }
      });

      this.grid.appendChild(tile);
    });

    this.resetCanvasPosition();
  }

  // Actualizar el índice del ejercicio activo en turno
  setActiveExerciseIndex(index) {
    this.currentExerciseIndex = index;
    if (this.currentLevel === 2 && this.activeRoutine) {
      this.renderExercises(this.activeRoutine, index);
    }
  }

  // ----------------------------------------------------
  // CONTROLES DE ZOOM Y DRAG (IDÉNTICO A IMAGEN 2)
  // ----------------------------------------------------
  setZoom(level, btn = null) {
    let zoomVal = 0.6;
    if (level === 'fit') {
      zoomVal = 0.5;
    } else {
      zoomVal = parseFloat(level);
    }

    soundManager.play(zoomVal > this.currentZoom ? "zoom-in" : "zoom-out");
    this.currentZoom = zoomVal;

    // Actualizar indicador numérico
    const percentageEl = document.getElementById("dockZoomVal") || document.getElementById("zoomPercentageDisplay");
    if (percentageEl) {
      percentageEl.textContent = `${Math.round(this.currentZoom * 100)}%`;
    }

    // Actualizar botones de zoom
    document.querySelectorAll(".zoom-btn").forEach(b => b.classList.remove("zoom-btn-current"));
    if (btn) {
      btn.classList.add("zoom-btn-current");
    }

    // Cambiar densidad visual del grid
    if (this.grid) {
      this.grid.classList.remove("zoom-density-dense", "zoom-density-normal", "zoom-density-large");
      if (this.currentZoom <= 0.4) {
        this.grid.classList.add("zoom-density-dense");
      } else if (this.currentZoom >= 0.8) {
        this.grid.classList.add("zoom-density-large");
      } else {
        this.grid.classList.add("zoom-density-normal");
      }
    }

    this.applyTransform();
  }

  resetCanvasPosition() {
    this.currentX = 0;
    this.currentY = 0;
    this.applyTransform();
  }

  applyTransform() {
    if (!this.wrapper) return;
    this.wrapper.style.transform = `translate3d(${this.currentX}px, ${this.currentY}px, 0) scale(${this.currentZoom})`;
  }

  setupEvents() {
    // Zoom Dock Buttons
    document.addEventListener("click", (e) => {
      const zoomBtn = e.target.closest(".zoom-btn");
      if (zoomBtn && zoomBtn.dataset.zoom) {
        this.setZoom(zoomBtn.dataset.zoom, zoomBtn);
      }
    });

    // Arrastre con puntero (Pan & Drag)
    const onDown = (e) => {
      if (e.target.closest('.editorial-floating-header') || 
          e.target.closest('.routine-active-bar') || 
          e.target.closest('.editorial-zoom-dock') ||
          e.target.closest('.set-logger-modal') ||
          e.target.closest('.modal-overlay')) {
        return;
      }

      this.isDragging = true;
      this.startX = e.clientX || (e.touches && e.touches[0].clientX);
      this.startY = e.clientY || (e.touches && e.touches[0].clientY);
      this.initialX = this.currentX;
      this.initialY = this.currentY;

      if (this.viewport) this.viewport.classList.add("dragging");
    };

    const onMove = (e) => {
      if (!this.isDragging) return;
      const clientX = e.clientX || (e.touches && e.touches[0].clientX);
      const clientY = e.clientY || (e.touches && e.touches[0].clientY);

      this.currentX = this.initialX + (clientX - this.startX);
      this.currentY = this.initialY + (clientY - this.startY);

      this.applyTransform();
    };

    const onUp = () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.viewport) this.viewport.classList.remove("dragging");
    };

    if (this.viewport) {
      this.viewport.addEventListener("mousedown", onDown);
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);

      this.viewport.addEventListener("touchstart", onDown, { passive: true });
      window.addEventListener("touchmove", onMove, { passive: true });
      window.addEventListener("touchend", onUp);
    }

    // Atajos de Teclado
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "1") this.setZoom(0.35);
      else if (e.key === "2") this.setZoom(0.6);
      else if (e.key === "3") this.setZoom(0.95);
      else if (e.key === "f" || e.key === "F") this.setZoom("fit");
    });
  }
}
