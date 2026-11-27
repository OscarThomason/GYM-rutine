// Gestor y Constructor de Rutinas de GYM-RUTINE • Collage Visual con Superseries y Catálogo Integrado
import { getRoutines, saveRoutine } from '../services/storage.js';
import { EXERCISES, searchExercises } from '../data/exercises.js';
import { translateExerciseName, translateMuscle, getExerciseVideoInfo } from '../data/translator.js';
import { soundManager } from '../services/sound.js';

export class RoutineManager {
  constructor(options = {}) {
    this.container = options.container;
    this.onStartRoutine = options.onStartRoutine || null;
    this.onClose = options.onClose || null;

    this.currentEditingRoutine = null;
    this.selectedBlocks = []; // Bloques de ejercicios (simples o superseries)
    this.isCatalogOpen = false;
    this.superserieTargetIndex = null; // Índice del bloque al que se le vinculará un segundo ejercicio
    this.catalogFilter = 'all';
    this.catalogQuery = '';
  }

  // Renderizar el constructor de rutina estilo collage editable
  renderRoutineEditor(routineToEdit = null) {
    if (!this.container) return;

    const isNew = !routineToEdit;
    const routine = routineToEdit ? JSON.parse(JSON.stringify(routineToEdit)) : {
      id: `routine_${Date.now()}`,
      title: "Nueva Rutina de Potencia",
      category: "Torso Empuje",
      gymName: "Gimnasio Principal",
      coverImage: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=900&auto=format&fit=crop&q=80",
      createdAt: new Date().toISOString(),
      exercises: []
    };

    this.currentEditingRoutine = routine;

    // Normalizar ejercicios existentes a bloques (soportando superseries si ya las tuviera)
    this.selectedBlocks = (routine.exercises || []).map(item => {
      if (item.isSuperserie) {
        return item;
      }
      return {
        id: item.id || `blk_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        isSuperserie: false,
        exerciseA: {
          name: translateExerciseName(item.name || item.exerciseA?.name),
          originalName: item.name || item.exerciseA?.originalName || item.name,
          primaryMuscles: item.primaryMuscles || item.exerciseA?.primaryMuscles || ["chest"],
          muscleGroup: item.muscleGroup || item.exerciseA?.muscleGroup || "chest",
          image: item.image || item.exerciseA?.image || "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400",
          video: item.video || item.exerciseA?.video || "",
          video_id: item.video_id || item.exerciseA?.video_id || null,
          targetSets: (item.sets || []).length || 3,
          targetReps: item.sets?.[0]?.reps || 10,
          restTime: item.restTime || 60,
          sets: item.sets || this.createDefaultSets(3, 10)
        },
        exerciseB: item.exerciseB || null
      };
    });

    this.container.innerHTML = `
      <div class="collage-builder-wrapper">
        <!-- Barra Superior Limpia y Minimalista -->
        <div class="builder-topbar-clean">
          <button type="button" class="btn-builder-back" id="btnEditorBack">
            ← Volver
          </button>
          
          <div class="builder-title-block">
            <span class="builder-eyebrow">${isNew ? 'NUEVA RUTINA' : 'EDITAR PROGRAMA'}</span>
            <input type="text" class="clean-underline-input builder-routine-title-input" id="routineTitleInput" 
                   value="${routine.title}" placeholder="Escribe el nombre de la rutina..." />
          </div>

          <button type="button" class="btn-builder-save-primary" id="btnEditorSave">
            Guardar Rutina
          </button>
        </div>

        <!-- Metadatos de la Rutina (Ubicación y Enfoque sin cajas) -->
        <div class="builder-metadata-row">
          <div class="clean-field-inline">
            <label>Ubicación / Gimnasio:</label>
            <input type="text" class="clean-underline-input" id="routineGymInput" 
                   value="${routine.gymName || 'Gimnasio Principal'}" placeholder="Ej. Iron Temple Gym" />
          </div>

          <div class="clean-field-inline">
            <label>Categoría / Enfoque:</label>
            <select class="clean-underline-select" id="routineCategorySelect">
              <option value="Torso Empuje" ${routine.category === 'Torso Empuje' ? 'selected' : ''}>Torso Empuje</option>
              <option value="Torso Tracción" ${routine.category === 'Torso Tracción' ? 'selected' : ''}>Torso Tracción</option>
              <option value="Pierna Completa" ${routine.category === 'Pierna Completa' ? 'selected' : ''}>Pierna Completa</option>
              <option value="Full Body" ${routine.category === 'Full Body' ? 'selected' : ''}>Full Body</option>
              <option value="Brazos & Hombros" ${routine.category === 'Brazos & Hombros' ? 'selected' : ''}>Brazos & Hombros</option>
              <option value="Core & Funcional" ${routine.category === 'Core & Funcional' ? 'selected' : ''}>Core & Funcional</option>
            </select>
          </div>

          <div class="builder-stats-counter">
            <span id="builderExercisesCount">${this.getExerciseCountText()}</span>
          </div>
        </div>

        <!-- Lienzo Collage Modificable de la Rutina -->
        <div class="builder-collage-canvas">
          <div class="builder-collage-grid" id="builderCollageGrid">
            <!-- Recuadros de ejercicios y superseries inyectados -->
          </div>
        </div>

        <!-- Explorador de Catálogo Integrado In-Situ (Despliegue directo) -->
        <div class="inline-catalog-drawer" id="inlineCatalogDrawer" style="display: none;">
          <div class="drawer-header-row">
            <div>
              <h3 class="drawer-title" id="drawerCatalogTitle">Explorador de Catálogo</h3>
              <p class="drawer-sub" id="drawerCatalogSubtitle">Haz clic en cualquier ejercicio de Exercemus para incorporarlo al programa.</p>
            </div>
            <button type="button" class="btn-drawer-close" id="btnCloseInlineCatalog">✕ Cerrar</button>
          </div>

          <div class="drawer-controls-row">
            <div class="drawer-search-box">
              <input type="text" class="clean-underline-input" id="inlineCatalogSearchInput" 
                     placeholder="Buscar ejercicio o músculo (ej. sentadilla, press, dominadas)..." />
            </div>
            <div class="drawer-filters-pills" id="inlineCatalogFilters">
              <button type="button" class="btn-filter-pill active" data-group="all">Todos</button>
              <button type="button" class="btn-filter-pill" data-group="chest">Pecho</button>
              <button type="button" class="btn-filter-pill" data-group="back">Espalda</button>
              <button type="button" class="btn-filter-pill" data-group="legs">Piernas</button>
              <button type="button" class="btn-filter-pill" data-group="shoulders">Hombros</button>
              <button type="button" class="btn-filter-pill" data-group="arms">Brazos</button>
              <button type="button" class="btn-filter-pill" data-group="core">Core</button>
            </div>
          </div>

          <!-- Mosaico de resultados del catálogo -->
          <div class="drawer-results-grid" id="inlineCatalogResults">
            <!-- Inyectado dinámicamente -->
          </div>
        </div>
      </div>
    `;

    this.renderCollageBlocks();
    this.setupEvents();
  }

  createDefaultSets(count = 3, reps = 10) {
    const sets = [];
    for (let i = 1; i <= count; i++) {
      sets.push({
        setNumber: i,
        previousWeight: 0,
        weight: 20,
        unit: "kg",
        reps: reps,
        completed: false
      });
    }
    return sets;
  }

  getExerciseCountText() {
    let totalItems = 0;
    let superseriesCount = 0;
    this.selectedBlocks.forEach(b => {
      if (b.isSuperserie) {
        totalItems += 2;
        superseriesCount++;
      } else {
        totalItems += 1;
      }
    });

    if (superseriesCount > 0) {
      return `${totalItems} ejercicios • ${superseriesCount} superserie${superseriesCount > 1 ? 's' : ''}`;
    }
    return `${totalItems} ejercicio${totalItems !== 1 ? 's' : ''}`;
  }

  // Renderizar la cuadrícula visual del collage editable
  renderCollageBlocks() {
    const grid = document.getElementById("builderCollageGrid");
    const countEl = document.getElementById("builderExercisesCount");
    if (!grid) return;

    if (countEl) countEl.textContent = this.getExerciseCountText();

    let tilesHtml = "";

    this.selectedBlocks.forEach((block, index) => {
      const order = String(index + 1).padStart(2, '0');

      if (block.isSuperserie && block.exerciseB) {
        // Bloque de Superserie (01A + 01B)
        const exA = block.exerciseA;
        const exB = block.exerciseB;
        const setsCount = (exA.sets || []).length;
        const restSec = exA.restTime || 90;

        tilesHtml += `
          <div class="builder-tile builder-tile-superserie" data-block-index="${index}">
            <div class="tile-superserie-badge">
              <span>${order} SUPERSERIE</span>
              <button type="button" class="btn-unlink-superserie" data-action="unlink-superserie" data-index="${index}" title="Separar superserie">
                Desvincular
              </button>
            </div>

            <!-- Mitad Ejercicio A -->
            <div class="superserie-half half-a">
              <img src="${exA.image || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400'}" alt="${exA.name}" class="superserie-img" />
              <div class="superserie-info-overlay">
                <span class="sub-letter-badge">${order}A</span>
                <h4 class="sub-exercise-name">${exA.name}</h4>
                <span class="sub-muscle-tag">${translateMuscle(exA.muscleGroup || exA.primaryMuscles?.[0])}</span>
              </div>
            </div>

            <!-- Mitad Ejercicio B -->
            <div class="superserie-half half-b">
              <img src="${exB.image || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400'}" alt="${exB.name}" class="superserie-img" />
              <div class="superserie-info-overlay">
                <span class="sub-letter-badge">${order}B</span>
                <h4 class="sub-exercise-name">${exB.name}</h4>
                <span class="sub-muscle-tag">${translateMuscle(exB.muscleGroup || exB.primaryMuscles?.[0])}</span>
              </div>
            </div>

            <!-- Configuración Conjunta de Series y Descanso -->
            <div class="tile-bottom-controls">
              <div class="stepper-inline">
                <button type="button" class="btn-stepper-micro" data-action="minus-set" data-index="${index}">−</button>
                <span class="stepper-text tabular-nums">${setsCount} series</span>
                <button type="button" class="btn-stepper-micro" data-action="plus-set" data-index="${index}">+</button>
              </div>

              <span class="rest-indicator-inline tabular-nums">⏱️ ${restSec}s desc</span>

              <button type="button" class="btn-tile-remove" data-action="remove-block" data-index="${index}" title="Eliminar bloque">✕</button>
            </div>
          </div>
        `;
      } else {
        // Bloque de Ejercicio Individual (01)
        const ex = block.exerciseA;
        const setsCount = (ex.sets || []).length;
        const targetReps = ex.targetReps || ex.sets?.[0]?.reps || 10;
        const restSec = ex.restTime || 60;
        const muscle = translateMuscle(ex.muscleGroup || ex.primaryMuscles?.[0]);

        tilesHtml += `
          <div class="builder-tile builder-tile-single" data-block-index="${index}">
            <img src="${ex.image || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400'}" alt="${ex.name}" class="tile-single-bg" />
            <div class="tile-single-gradient"></div>

            <div class="tile-top-header">
              <span class="tile-order-tag">${order}</span>
              <span class="tile-muscle-tag">${muscle}</span>
              <button type="button" class="btn-tile-remove" data-action="remove-block" data-index="${index}" title="Eliminar">✕</button>
            </div>

            <div class="tile-center-content">
              <h4 class="tile-exercise-title">${ex.name}</h4>
            </div>

            <div class="tile-bottom-settings">
              <div class="tile-meta-steppers">
                <div class="stepper-inline">
                  <button type="button" class="btn-stepper-micro" data-action="minus-set" data-index="${index}">−</button>
                  <span class="stepper-text tabular-nums">${setsCount} series</span>
                  <button type="button" class="btn-stepper-micro" data-action="plus-set" data-index="${index}">+</button>
                </div>

                <div class="reps-inline-box">
                  <input type="number" class="mini-reps-input tabular-nums" data-action="update-reps" data-index="${index}" value="${targetReps}" min="1" max="100" />
                  <span class="reps-label">reps</span>
                </div>

                <div class="rest-inline-box">
                  <input type="number" class="mini-rest-input tabular-nums" data-action="update-rest" data-index="${index}" value="${restSec}" step="15" min="15" max="300" />
                  <span class="rest-label">s desc</span>
                </div>
              </div>

              <!-- Botón para Vincular Superserie -->
              <button type="button" class="btn-link-superserie-action" data-action="link-superserie" data-index="${index}">
                + Vincular Superserie
              </button>
            </div>
          </div>
        `;
      }
    });

    // Tile Limpio "+" para seguir agregando ejercicios
    tilesHtml += `
      <div class="builder-tile tile-add-next-exercise" id="btnTileAddExercise">
        <div class="add-tile-circle">+</div>
        <span class="add-tile-title">Añadir Ejercicio</span>
        <span class="add-tile-sub">Explora el catálogo de 872 ejercicios</span>
      </div>
    `;

    grid.innerHTML = tilesHtml;
    this.bindBlockEvents();
  }

  // Vincular eventos de los bloques interactivos
  bindBlockEvents() {
    const grid = document.getElementById("builderCollageGrid");
    if (!grid) return;

    // Tile "+" al final del collage
    const btnAdd = grid.querySelector("#btnTileAddExercise");
    if (btnAdd) {
      btnAdd.addEventListener("click", () => {
        soundManager.play("open");
        this.openInlineCatalog(null); // Añadir como nuevo ejercicio
      });
    }

    // Botones dentro de cada bloque
    grid.querySelectorAll("[data-action]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const action = e.currentTarget.dataset.action;
        const idx = parseInt(e.currentTarget.dataset.index, 10);
        soundManager.play("tap");

        if (action === "remove-block") {
          this.selectedBlocks.splice(idx, 1);
          this.renderCollageBlocks();
        } else if (action === "plus-set") {
          const blk = this.selectedBlocks[idx];
          const exA = blk.exerciseA;
          const currentCount = (exA.sets || []).length;
          exA.sets.push({
            setNumber: currentCount + 1,
            previousWeight: 0,
            weight: exA.sets?.[currentCount - 1]?.weight || 20,
            unit: "kg",
            reps: exA.targetReps || 10,
            completed: false
          });
          if (blk.isSuperserie && blk.exerciseB) {
            blk.exerciseB.sets.push({
              setNumber: currentCount + 1,
              previousWeight: 0,
              weight: blk.exerciseB.sets?.[currentCount - 1]?.weight || 15,
              unit: "kg",
              reps: blk.exerciseB.targetReps || 12,
              completed: false
            });
          }
          this.renderCollageBlocks();
        } else if (action === "minus-set") {
          const blk = this.selectedBlocks[idx];
          if ((blk.exerciseA.sets || []).length > 1) {
            blk.exerciseA.sets.pop();
            if (blk.isSuperserie && blk.exerciseB) {
              blk.exerciseB.sets.pop();
            }
            this.renderCollageBlocks();
          }
        } else if (action === "link-superserie") {
          soundManager.play("open");
          this.openInlineCatalog(idx); // Abrir catálogo para vincular superserie a este bloque
        } else if (action === "unlink-superserie") {
          const blk = this.selectedBlocks[idx];
          if (blk.isSuperserie && blk.exerciseB) {
            // Convertir el segundo ejercicio en un bloque individual contiguo
            const exBBlock = {
              id: `blk_${Date.now()}_b`,
              isSuperserie: false,
              exerciseA: blk.exerciseB,
              exerciseB: null
            };
            blk.isSuperserie = false;
            blk.exerciseB = null;
            this.selectedBlocks.splice(idx + 1, 0, exBBlock);
            this.renderCollageBlocks();
          }
        }
      });
    });

    // Inputs de Repeticiones y Descanso
    grid.querySelectorAll(".mini-reps-input").forEach(input => {
      input.addEventListener("change", (e) => {
        const idx = parseInt(e.target.dataset.index, 10);
        const val = parseInt(e.target.value, 10) || 10;
        const blk = this.selectedBlocks[idx];
        if (blk && blk.exerciseA) {
          blk.exerciseA.targetReps = val;
          (blk.exerciseA.sets || []).forEach(s => s.reps = val);
        }
      });
    });

    grid.querySelectorAll(".mini-rest-input").forEach(input => {
      input.addEventListener("change", (e) => {
        const idx = parseInt(e.target.dataset.index, 10);
        const val = parseInt(e.target.value, 10) || 60;
        const blk = this.selectedBlocks[idx];
        if (blk && blk.exerciseA) {
          blk.exerciseA.restTime = val;
        }
      });
    });
  }

  // Abrir el catálogo integrado in-situ
  openInlineCatalog(targetSuperserieIndex = null) {
    this.superserieTargetIndex = targetSuperserieIndex;
    const drawer = document.getElementById("inlineCatalogDrawer");
    const drawerTitle = document.getElementById("drawerCatalogTitle");
    const drawerSub = document.getElementById("drawerCatalogSubtitle");

    if (drawer) {
      drawer.style.display = "flex";
      this.isCatalogOpen = true;

      if (targetSuperserieIndex !== null) {
        const targetBlock = this.selectedBlocks[targetSuperserieIndex];
        const exName = targetBlock?.exerciseA?.name || "Ejercicio";
        drawerTitle.textContent = `Vincular Superserie con "${exName}"`;
        drawerSub.textContent = "Selecciona el segundo ejercicio que se realizará de forma consecutiva sin descanso.";
      } else {
        drawerTitle.textContent = "Catálogo de Ejercicios (Exercemus)";
        drawerSub.textContent = "Selecciona un movimiento para añadirlo al mosaico de la rutina.";
      }

      this.renderInlineCatalogResults();
      drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  closeInlineCatalog() {
    const drawer = document.getElementById("inlineCatalogDrawer");
    if (drawer) {
      drawer.style.display = "none";
      this.isCatalogOpen = false;
      this.superserieTargetIndex = null;
    }
  }

  renderInlineCatalogResults() {
    const container = document.getElementById("inlineCatalogResults");
    if (!container) return;

    const q = this.catalogQuery || "";
    const filter = this.catalogFilter || "all";
    const results = searchExercises(q, filter).slice(0, 48);

    if (results.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; color: var(--color-gray-400); padding: 3rem 1rem;">
          <p style="font-family: var(--font-mono); font-size: 12px; color: var(--color-white); margin-bottom: 6px;">No se encontraron resultados</p>
          <p style="font-size: 11px;">Intenta con otro término o grupo muscular.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = results.map(ex => {
      const nameEs = ex.name_es || translateExerciseName(ex.name);
      const muscle = translateMuscle(ex.muscle_group || ex.primary_muscles?.[0]);
      const img = ex.image || 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=300';
      const videoInfo = getExerciseVideoInfo(ex);

      return `
        <div class="drawer-catalog-card" data-exercise-id="${ex.id}">
          <div class="catalog-card-thumb">
            <img src="${img}" alt="${nameEs}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=300'" />
            <span class="card-muscle-pill">${muscle}</span>
          </div>
          <div class="catalog-card-body">
            <h5 class="card-exercise-name">${nameEs}</h5>
            <span class="card-original-name">${ex.name}</span>
          </div>
          <div class="catalog-card-actions">
            <button type="button" class="btn-preview-video" data-video-url="${videoInfo.directWatchUrl}" title="Ver demostración técnica">
              ▶ Video
            </button>
            <button type="button" class="btn-select-exercise-action" data-action="add-to-routine">
              ${this.superserieTargetIndex !== null ? '+ Vincular' : '+ Añadir'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Eventos de selección de ejercicio
    container.querySelectorAll(".drawer-catalog-card").forEach(card => {
      const exId = card.dataset.exerciseId;
      const ex = EXERCISES.find(item => item.id === exId);

      // Clic en añadir
      const btnAdd = card.querySelector("[data-action='add-to-routine']");
      if (btnAdd && ex) {
        btnAdd.addEventListener("click", (e) => {
          e.stopPropagation();
          soundManager.play("set-complete");
          this.handleExerciseSelectedFromCatalog(ex);
        });
      }

      // Clic en ver video
      const btnVid = card.querySelector(".btn-preview-video");
      if (btnVid && ex) {
        btnVid.addEventListener("click", (e) => {
          e.stopPropagation();
          soundManager.play("open");
          const videoInfo = getExerciseVideoInfo(ex);
          window.open(videoInfo.directWatchUrl, '_blank', 'noopener,noreferrer');
        });
      }

      // Clic en toda la tarjeta también añade
      card.addEventListener("click", () => {
        if (ex) {
          soundManager.play("set-complete");
          this.handleExerciseSelectedFromCatalog(ex);
        }
      });
    });
  }

  handleExerciseSelectedFromCatalog(exercise) {
    const formattedEx = {
      id: exercise.id,
      name: exercise.name_es || translateExerciseName(exercise.name),
      originalName: exercise.name,
      primaryMuscles: exercise.primary_muscles || ["chest"],
      muscleGroup: exercise.muscle_group || "chest",
      image: exercise.image || "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=400",
      video: exercise.video || "",
      video_id: exercise.video_id || null,
      targetSets: 3,
      targetReps: 10,
      restTime: exercise.default_rest || 60,
      sets: this.createDefaultSets(3, 10)
    };

    if (this.superserieTargetIndex !== null && this.selectedBlocks[this.superserieTargetIndex]) {
      // Vincular como ejercicio B formando una Superserie
      const targetBlock = this.selectedBlocks[this.superserieTargetIndex];
      targetBlock.isSuperserie = true;
      targetBlock.exerciseB = formattedEx;
      targetBlock.exerciseB.sets = this.createDefaultSets((targetBlock.exerciseA.sets || []).length, 12);
      this.superserieTargetIndex = null;
    } else {
      // Añadir como nuevo bloque individual
      const newBlock = {
        id: `blk_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        isSuperserie: false,
        exerciseA: formattedEx,
        exerciseB: null
      };
      this.selectedBlocks.push(newBlock);
    }

    this.closeInlineCatalog();
    this.renderCollageBlocks();
  }

  setupEvents() {
    // Volver
    const btnBack = document.getElementById("btnEditorBack");
    if (btnBack) {
      btnBack.addEventListener("click", () => {
        soundManager.play("click");
        if (this.onClose) this.onClose();
      });
    }

    // Guardar Rutina
    const btnSave = document.getElementById("btnEditorSave");
    if (btnSave) {
      btnSave.addEventListener("click", () => {
        const titleInput = document.getElementById("routineTitleInput");
        const gymInput = document.getElementById("routineGymInput");
        const categorySelect = document.getElementById("routineCategorySelect");

        const title = titleInput?.value?.trim() || "Nueva Rutina";
        const gymName = gymInput?.value?.trim() || "Gimnasio Principal";
        const category = categorySelect?.value || "Torso Empuje";

        if (this.selectedBlocks.length === 0) {
          alert("Añade al menos un ejercicio a la rutina para poder guardarla.");
          return;
        }

        // Mapear bloques de nuevo a la estructura de ejercicios
        const finalizedExercises = [];
        this.selectedBlocks.forEach(blk => {
          if (blk.isSuperserie && blk.exerciseB) {
            finalizedExercises.push({
              isSuperserie: true,
              name: `${blk.exerciseA.name} + ${blk.exerciseB.name}`,
              exerciseA: blk.exerciseA,
              exerciseB: blk.exerciseB,
              sets: blk.exerciseA.sets || [],
              restTime: Math.max(blk.exerciseA.restTime || 60, blk.exerciseB.restTime || 60),
              image: blk.exerciseA.image
            });
          } else {
            const ex = blk.exerciseA;
            finalizedExercises.push({
              name: ex.name,
              primaryMuscles: ex.primaryMuscles,
              muscleGroup: ex.muscleGroup,
              image: ex.image,
              video: ex.video,
              video_id: ex.video_id,
              restTime: ex.restTime || 60,
              targetSetsReps: `${(ex.sets || []).length} series × ${ex.targetReps || 10} reps`,
              sets: ex.sets || []
            });
          }
        });

        const routine = this.currentEditingRoutine || { id: `routine_${Date.now()}` };
        routine.title = title;
        routine.gymName = gymName;
        routine.category = category;
        routine.exercises = finalizedExercises;
        routine.coverImage = finalizedExercises[0]?.image || finalizedExercises[0]?.exerciseA?.image || routine.coverImage;

        saveRoutine(routine);
        soundManager.play("set-complete");

        if (this.onClose) this.onClose();
        if (this.onStartRoutine) this.onStartRoutine(routine);
      });
    }

    // Cerrar catálogo inline
    const btnCloseDrawer = document.getElementById("btnCloseInlineCatalog");
    if (btnCloseDrawer) {
      btnCloseDrawer.addEventListener("click", () => {
        soundManager.play("click");
        this.closeInlineCatalog();
      });
    }

    // Buscador instantáneo del catálogo
    const searchInput = document.getElementById("inlineCatalogSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.catalogQuery = e.target.value.trim();
        this.renderInlineCatalogResults();
      });
    }

    // Filtros de músculo del catálogo
    const filtersContainer = document.getElementById("inlineCatalogFilters");
    if (filtersContainer) {
      filtersContainer.querySelectorAll(".btn-filter-pill").forEach(btn => {
        btn.addEventListener("click", (e) => {
          soundManager.play("tap");
          filtersContainer.querySelectorAll(".btn-filter-pill").forEach(b => b.classList.remove("active"));
          e.currentTarget.classList.add("active");
          this.catalogFilter = e.currentTarget.dataset.group || 'all';
          this.renderInlineCatalogResults();
        });
      });
    }
  }
}
