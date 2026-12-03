// Gestor y Constructor de Rutinas de GYM-RUTINE • Collage Visual con Superseries y Catálogo Integrado
import { getRoutines, saveRoutine } from '../services/storage.js';
import { EXERCISES, searchExercises } from '../data/exercises.js';
import { translateExerciseName, translateMuscle, getExerciseVideoInfo } from '../data/translator.js';
import { soundManager } from '../services/sound.js';
import { ExerciseFigure } from './exerciseFigure.js';

export class RoutineManager {
  constructor(options = {}) {
    this.container = options.container;
    this.onStartRoutine = options.onStartRoutine || null;
    this.onClose = options.onClose || null;

    this.currentEditingRoutine = null;
    this.selectedBlocks = []; // Bloques de ejercicios (simples o superseries)
    this.isCatalogOpen = false;
    this.superserieTargetIndex = null; // Índice del bloque al que se le vinculará un segundo ejercicio
    this.catalogMuscleFilter = 'all';
    this.catalogEquipmentFilter = 'all';
    this.catalogQuery = '';
    this.inlinePageSize = 24;
    this.inlineFilteredList = [];
    this.inlineRenderedCount = 0;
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
          image: ExerciseFigure.getDataUri(item),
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

        <!-- Explorador de Catálogo Integrado In-Situ (SmartWorkout 1,066 ejercicios) -->
        <div class="inline-catalog-drawer" id="inlineCatalogDrawer" style="display: none;">
          <div class="drawer-header-row">
            <div>
              <h3 class="drawer-title" id="drawerCatalogTitle">Catálogo de Ejercicios SmartWorkout</h3>
              <p class="drawer-sub" id="drawerCatalogSubtitle">Haz clic en cualquier ejercicio para incorporarlo al programa.</p>
            </div>
            <button type="button" class="btn-drawer-close" id="btnCloseInlineCatalog">✕ Cerrar</button>
          </div>

          <div class="drawer-controls-row">
            <div class="drawer-search-box">
              <input type="text" class="clean-underline-input" id="inlineCatalogSearchInput" 
                     placeholder="Buscar ejercicio, músculo o técnica (ej. sentadilla, press, dominadas)..." />
            </div>
            <!-- Filtros por Grupo Muscular en Español -->
            <div class="drawer-filters-pills" id="inlineCatalogMuscleFilters">
              <button type="button" class="btn-filter-pill active" data-muscle="all">Todos</button>
              <button type="button" class="btn-filter-pill" data-muscle="Pecho">Pecho</button>
              <button type="button" class="btn-filter-pill" data-muscle="Espalda">Espalda</button>
              <button type="button" class="btn-filter-pill" data-muscle="Hombros">Hombros</button>
              <button type="button" class="btn-filter-pill" data-muscle="Piernas">Piernas</button>
              <button type="button" class="btn-filter-pill" data-muscle="Glúteos">Glúteos</button>
              <button type="button" class="btn-filter-pill" data-muscle="Bíceps">Bíceps</button>
              <button type="button" class="btn-filter-pill" data-muscle="Tríceps">Tríceps</button>
              <button type="button" class="btn-filter-pill" data-muscle="Antebrazos">Antebrazos</button>
              <button type="button" class="btn-filter-pill" data-muscle="Abdominales">Abdominales</button>
            </div>
            <!-- Filtros por Equipamiento -->
            <div class="drawer-filters-pills" id="inlineCatalogEquipmentFilters" style="border-top: 1px solid rgba(255,255,255,0.06); padding-top: 6px;">
              <span class="filter-row-label">EQUIPO:</span>
              <button type="button" class="btn-filter-tag-micro active" data-equipment="all">Todos</button>
              <button type="button" class="btn-filter-tag-micro" data-equipment="Barra">Barra</button>
              <button type="button" class="btn-filter-tag-micro" data-equipment="Mancuernas">Mancuernas</button>
              <button type="button" class="btn-filter-tag-micro" data-equipment="Polea">Polea</button>
              <button type="button" class="btn-filter-tag-micro" data-equipment="Máquina">Máquina</button>
              <button type="button" class="btn-filter-tag-micro" data-equipment="Peso corporal">Peso corporal</button>
            </div>
          </div>

          <!-- Mosaico de resultados del catálogo (paginado 24 en 24) -->
          <div class="drawer-scroll-wrapper" id="inlineCatalogScrollWrapper">
            <div class="drawer-results-grid" id="inlineCatalogResults">
              <!-- Inyectado dinámicamente -->
            </div>
            <div class="catalog-pagination-bar" id="inlineCatalogPaginationBar" style="display: none; padding-top: 1rem;">
              <span class="catalog-pagination-meta" id="inlineCatalogPaginationMeta"></span>
              <button type="button" class="btn-catalog-load-more" id="btnInlineCatalogLoadMore">
                Cargar más ejercicios
              </button>
            </div>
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
              <img src="${exA.image || ExerciseFigure.getDataUri(exA)}" alt="${exA.name}" class="superserie-img" onerror="this.onerror=null; this.src='${ExerciseFigure.getDataUri(exA)}';" />
              <div class="superserie-info-overlay">
                <span class="sub-letter-badge">${order}A</span>
                <h4 class="sub-exercise-name">${exA.name}</h4>
                <span class="sub-muscle-tag">${exA.muscleGroup || (exA.muscles && exA.muscles[0]) || 'General'}</span>
              </div>
            </div>

            <!-- Mitad Ejercicio B -->
            <div class="superserie-half half-b">
              <img src="${exB.image || ExerciseFigure.getDataUri(exB)}" alt="${exB.name}" class="superserie-img" onerror="this.onerror=null; this.src='${ExerciseFigure.getDataUri(exB)}';" />
              <div class="superserie-info-overlay">
                <span class="sub-letter-badge">${order}B</span>
                <h4 class="sub-exercise-name">${exB.name}</h4>
                <span class="sub-muscle-tag">${exB.muscleGroup || (exB.muscles && exB.muscles[0]) || 'General'}</span>
              </div>
            </div>

            <!-- Configuración Conjunta de Series y Descanso -->
            <div class="tile-bottom-controls">
              <div class="stepper-inline">
                <button type="button" class="btn-stepper-micro" data-action="minus-set" data-index="${index}">−</button>
                <span class="stepper-text tabular-nums">${setsCount} series</span>
                <button type="button" class="btn-stepper-micro" data-action="plus-set" data-index="${index}">+</button>
              </div>

              <span class="rest-indicator-inline tabular-nums">${restSec}s desc</span>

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
        const muscle = ex.muscleGroup || (ex.muscles && ex.muscles[0]) || 'General';
        const fallbackSvg = ExerciseFigure.getDataUri(ex);
        const imgSrc = ex.image || fallbackSvg;

        tilesHtml += `
          <div class="builder-tile builder-tile-single" data-block-index="${index}">
            <img src="${imgSrc}" alt="${ex.name}" class="tile-single-bg" onerror="this.onerror=null; this.src='${fallbackSvg}';" />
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
        drawerTitle.textContent = "Catálogo de Ejercicios (SmartWorkout)";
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

  createInlineCatalogCard(ex) {
    const nameEs = ex.name || ex.name_es || "Ejercicio";
    const muscle = (ex.muscles && ex.muscles.length > 0) ? ex.muscles.join(" • ") : (ex.muscleGroup || "General");
    const imgSrc = ex.hdImage || ex.image;

    const card = document.createElement("div");
    card.className = "drawer-catalog-card";
    card.dataset.exerciseId = ex.id;

    const thumb = document.createElement("div");
    thumb.className = "catalog-card-thumb";
    thumb.style.background = "#080808";

    if (imgSrc) {
      const img = document.createElement("img");
      img.src = imgSrc;
      img.alt = nameEs;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => {
        img.remove();
        thumb.insertAdjacentHTML("afterbegin", ExerciseFigure.getSvg(ex));
      }, { once: true });
      thumb.appendChild(img);
    } else {
      thumb.insertAdjacentHTML("afterbegin", ExerciseFigure.getSvg(ex));
    }

    const pill = document.createElement("span");
    pill.className = "card-muscle-pill";
    pill.textContent = muscle;
    thumb.appendChild(pill);

    const body = document.createElement("div");
    body.className = "catalog-card-body";
    body.innerHTML = `
      <h5 class="card-exercise-name">${nameEs}</h5>
      <span class="card-original-name">${ex.equipment || "General"}${ex.englishName ? ` • ${ex.englishName}` : ""}</span>
    `;

    const actions = document.createElement("div");
    actions.className = "catalog-card-actions";
    actions.innerHTML = `
      <a href="${ex.detailUrl || "#"}" target="_blank" rel="noopener noreferrer" class="btn-preview-video" title="Ver técnica en SmartWorkout">
        ↗ Guía
      </a>
      <button type="button" class="btn-select-exercise-action" data-action="add-to-routine">
        ${this.superserieTargetIndex !== null ? "+ Vincular" : "+ Añadir"}
      </button>
    `;

    const link = actions.querySelector("a");
    if (link) link.addEventListener("click", (e) => e.stopPropagation());

    const btnAdd = actions.querySelector("[data-action='add-to-routine']");
    if (btnAdd) {
      btnAdd.addEventListener("click", (e) => {
        e.stopPropagation();
        soundManager.play("set-complete");
        this.handleExerciseSelectedFromCatalog(ex);
      });
    }

    card.addEventListener("click", () => {
      soundManager.play("set-complete");
      this.handleExerciseSelectedFromCatalog(ex);
    });

    card.appendChild(thumb);
    card.appendChild(body);
    card.appendChild(actions);
    return card;
  }

  renderInlineCatalogResults() {
    const container = document.getElementById("inlineCatalogResults");
    const paginationBar = document.getElementById("inlineCatalogPaginationBar");
    const btnLoadMore = document.getElementById("btnInlineCatalogLoadMore");
    if (!container) return;

    const q = this.catalogQuery || "";
    const muscle = this.catalogMuscleFilter || "all";
    const equipment = this.catalogEquipmentFilter || "all";
    const allResults = searchExercises(q, muscle, equipment);

    this.inlineFilteredList = allResults;
    this.inlineRenderedCount = 0;
    container.innerHTML = "";

    if (btnLoadMore && !btnLoadMore.dataset.bound) {
      btnLoadMore.dataset.bound = "1";
      btnLoadMore.addEventListener("click", () => {
        soundManager.play("click");
        this.appendInlineCatalogBatch();
      });
    }

    if (allResults.length === 0) {
      if (paginationBar) paginationBar.style.display = "none";
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; color: var(--color-gray-400); padding: 3rem 1rem;">
          <p style="font-family: var(--font-mono); font-size: 12px; color: var(--color-white); margin-bottom: 6px;">No se encontraron resultados</p>
          <p style="font-size: 11px;">Intenta con otro término, grupo muscular o equipamiento.</p>
        </div>
      `;
      return;
    }

    this.appendInlineCatalogBatch();
  }

  appendInlineCatalogBatch() {
    const container = document.getElementById("inlineCatalogResults");
    const paginationBar = document.getElementById("inlineCatalogPaginationBar");
    const paginationMeta = document.getElementById("inlineCatalogPaginationMeta");
    const btnLoadMore = document.getElementById("btnInlineCatalogLoadMore");
    if (!container) return;

    const total = this.inlineFilteredList.length;
    const start = this.inlineRenderedCount;
    if (start >= total) {
      if (paginationBar) paginationBar.style.display = "none";
      return;
    }

    const end = Math.min(start + this.inlinePageSize, total);
    const fragment = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      fragment.appendChild(this.createInlineCatalogCard(this.inlineFilteredList[i]));
    }
    container.appendChild(fragment);
    this.inlineRenderedCount = end;

    if (paginationBar) {
      const remaining = total - end;
      if (remaining > 0) {
        paginationBar.style.display = "flex";
        if (paginationMeta) paginationMeta.textContent = `Mostrando ${end} de ${total} ejercicios`;
        if (btnLoadMore) btnLoadMore.textContent = `Cargar más ejercicios (+${Math.min(this.inlinePageSize, remaining)})`;
      } else {
        paginationBar.style.display = "none";
      }
    }
  }

  handleExerciseSelectedFromCatalog(exercise) {
    const fallbackSvg = ExerciseFigure.getDataUri(exercise);
    const formattedEx = {
      id: exercise.id,
      name: exercise.name || exercise.name_es,
      englishName: exercise.englishName || "",
      originalName: exercise.englishName || exercise.name,
      primaryMuscles: exercise.muscles || [exercise.muscleGroup || "Pecho"],
      muscleGroup: exercise.muscleGroup || "Pecho",
      category: exercise.category || "Fuerza • Empuje",
      equipment: exercise.equipment || "Mancuernas",
      image: exercise.image || fallbackSvg,
      detailUrl: exercise.detailUrl || "",
      video: "",
      video_id: null,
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

    // Filtros de músculo del catálogo inline
    const muscleFilters = document.getElementById("inlineCatalogMuscleFilters");
    if (muscleFilters) {
      muscleFilters.querySelectorAll(".btn-filter-pill").forEach(btn => {
        btn.addEventListener("click", (e) => {
          soundManager.play("tap");
          muscleFilters.querySelectorAll(".btn-filter-pill").forEach(b => b.classList.remove("active"));
          e.currentTarget.classList.add("active");
          this.catalogMuscleFilter = e.currentTarget.dataset.muscle || 'all';
          this.renderInlineCatalogResults();
        });
      });
    }

    // Filtros de equipamiento del catálogo inline
    const equipFilters = document.getElementById("inlineCatalogEquipmentFilters");
    if (equipFilters) {
      equipFilters.querySelectorAll(".btn-filter-tag-micro").forEach(btn => {
        btn.addEventListener("click", (e) => {
          soundManager.play("tap");
          equipFilters.querySelectorAll(".btn-filter-tag-micro").forEach(b => b.classList.remove("active"));
          e.currentTarget.classList.add("active");
          this.catalogEquipmentFilter = e.currentTarget.dataset.equipment || 'all';
          this.renderInlineCatalogResults();
        });
      });
    }
  }
}
