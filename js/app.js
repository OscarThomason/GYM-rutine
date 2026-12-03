// Controlador Principal de GYM-RUTINE • Arquitectura Minimalista Contemporánea
import {
  initStorage,
  getRoutines,
  saveRoutine,
  getActiveWorkout,
  saveActiveWorkout,
  clearActiveWorkout,
  saveWorkoutPost,
  getWorkoutPosts
} from './services/storage.js';
import { authService } from './services/auth.js';
import { soundManager } from './services/sound.js';
import { restTimer, workoutChronometer } from './services/timer.js';
import { EditorialCollage } from './components/galleryGrid.js';
import { ProfileView } from './components/profileView.js';
import { RoutineManager } from './components/routineManager.js';
import { HistoryView } from './components/historyView.js';
import { EXERCISES, searchExercises } from './data/exercises.js';
import { calculateWorkoutMuscleHeatmap, renderBodySvg } from './data/muscleMap.js';
import { getExerciseVideoInfo, translateExercise, translateMuscle } from './data/translator.js';
import { ExerciseFigure } from './components/exerciseFigure.js';

class PreloaderManager {
  constructor(duration = 1000) {
    this.overlay = document.getElementById("preloader-overlay");
    this.canvas = null;
    this.ctx = null;
    this.animationId = null;
    this.startTime = null;
    this.duration = duration;
    this.createLoadingScreen();
  }

  createLoadingScreen() {
    if (!this.overlay) return;
    this.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: #050505;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 100000;
      transition: opacity 0.4s ease;
    `;

    this.canvas = document.createElement("canvas");
    this.canvas.width = 180;
    this.canvas.height = 180;
    this.ctx = this.canvas.getContext("2d");
    this.overlay.appendChild(this.canvas);

    const titleEl = document.createElement("div");
    titleEl.style.cssText = `
      font-family: 'Space Mono', monospace;
      font-size: 11px;
      letter-spacing: 0.2em;
      color: #FAFAFA;
      margin-top: 10px;
      text-transform: uppercase;
      font-weight: 600;
    `;
    titleEl.textContent = "GYM-RUTINE";
    this.overlay.appendChild(titleEl);

    this.startAnimation();
    // Seguro de desvanecimiento por temporizador
    setTimeout(() => this.complete(), this.duration + 200);
  }

  startAnimation() {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    let time = 0;
    let lastTime = 0;

    const dotRings = [
      { radius: 16, count: 8 },
      { radius: 28, count: 12 },
      { radius: 42, count: 16 },
      { radius: 56, count: 20 }
    ];

    const animate = (timestamp) => {
      if (!this.startTime) this.startTime = timestamp;
      if (!lastTime) lastTime = timestamp;
      const deltaTime = timestamp - lastTime;
      lastTime = timestamp;
      time += deltaTime * 0.001;

      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      // Centro
      this.ctx.beginPath();
      this.ctx.arc(centerX, centerY, 2.5, 0, Math.PI * 2);
      this.ctx.fillStyle = "rgba(250, 250, 250, 0.9)";
      this.ctx.fill();

      // Anillos concéntricos sutiles
      dotRings.forEach((ring, ringIndex) => {
        for (let i = 0; i < ring.count; i++) {
          const angle = (i / ring.count) * Math.PI * 2;
          const radiusPulse = Math.sin(time * 2.5 - ringIndex * 0.4) * 2;
          const x = centerX + Math.cos(angle) * (ring.radius + radiusPulse);
          const y = centerY + Math.sin(angle) * (ring.radius + radiusPulse);

          const opacityWave = 0.2 + Math.sin(time * 2.5 - ringIndex * 0.4 + i * 0.2) * 0.6;

          this.ctx.beginPath();
          this.ctx.arc(x, y, 1.5, 0, Math.PI * 2);
          this.ctx.fillStyle = `rgba(250, 250, 250, ${Math.max(0.1, opacityWave)})`;
          this.ctx.fill();
        }
      });

      if (timestamp - this.startTime >= this.duration) {
        this.complete();
        return;
      }

      this.animationId = requestAnimationFrame(animate);
    };

    this.animationId = requestAnimationFrame(animate);
  }

  complete() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    if (this.overlay) {
      this.overlay.style.opacity = "0";
      setTimeout(() => this.overlay?.remove(), 400);
    }
  }
}

class AppEditorialController {
  constructor() {
    this.collage = null;
    this.profileView = null;
    this.routineManager = null;
    this.historyView = null;

    this.activeRoutine = null;
    this.currentExerciseIndex = 0;
    this.isWorkoutActive = false;

    this.loggerExercise = null;
    this.loggerExerciseIndex = 0;

    this.catalogSelectedFilter = 'all';
    this.catalogSelectedMuscle = 'all';
    this.catalogSelectedEquipment = 'all';
    this.catalogPageSize = 24;
    this.catalogFilteredList = [];
    this.catalogRenderedCount = 0;
    this.catalogObserver = null;
    this.catalogSearchDebounce = null;
    this.selectedExerciseForDetail = null;
    this.builderCallback = null;
  }

  init() {
    initStorage();

    // Inicializar Sistema de Audio
    soundManager.initSoundWave("soundWaveCanvas");

    // Inicializar Collage Full-Bleed
    this.collage = new EditorialCollage({
      onSelectRoutine: (routine) => this.openRoutineDetail(routine),
      onSelectExercise: (exercise, index) => {
        // Solo abrir el logger si la sesión de entrenamiento está activa
        if (this.isWorkoutActive) {
          this.openSetLogger(exercise, index);
        } else {
          // Si la rutina aún no se ha iniciado, abrirla para inspección o invitar a iniciarla
          this.openSetLogger(exercise, index);
        }
      },
      onCreateRoutine: () => this.openNewRoutineModal()
    });

    // Cargar rutinas en Nivel 1 (Collage Principal)
    const routines = getRoutines();
    this.collage.renderRoutines(routines);

    // Inicializar Flujo de Autenticación
    this.setupAuthentication();

    // Inicializar Módulos y Eventos
    this.setupMinimalHeader();
    this.setupZoomDockAutohide();
    this.setupSetLoggerEvents();
    this.setupCatalogModal();
    this.setupHistoryModal();
    this.setupProfileModal();
    this.setupNewRoutineModal();
    this.setupVideoPlayerEvents();
    this.setupSummaryModalEvents();

    // Comprobar estado de autenticación inicial
    this.checkInitialAuthState();
  }

  // ----------------------------------------------------
  // 1. SISTEMA DE AUTENTICACIÓN (LOGIN & REGISTRO)
  // ----------------------------------------------------
  setupAuthentication() {
    const authViewport = document.getElementById("authViewport");
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const authSubtitle = document.getElementById("authSubtitle");
    const loginErrorMsg = document.getElementById("loginErrorMsg");
    const registerErrorMsg = document.getElementById("registerErrorMsg");
    const linkToggleMode = document.getElementById("linkToggleAuthMode");
    const linkForgot = document.getElementById("linkForgotPassword");

    let isRegisterMode = false;

    // Alternar entre modo Login y Registro
    if (linkToggleMode) {
      linkToggleMode.addEventListener("click", (e) => {
        e.preventDefault();
        soundManager.play("click");
        isRegisterMode = !isRegisterMode;

        if (isRegisterMode) {
          if (loginForm) loginForm.style.display = "none";
          if (registerForm) registerForm.style.display = "flex";
          if (authSubtitle) authSubtitle.textContent = "Crear Cuenta";
          linkToggleMode.textContent = "Ya tengo cuenta";
        } else {
          if (loginForm) loginForm.style.display = "flex";
          if (registerForm) registerForm.style.display = "none";
          if (authSubtitle) authSubtitle.textContent = "Iniciar Sesión";
          linkToggleMode.textContent = "Crear cuenta";
        }

        if (loginErrorMsg) loginErrorMsg.textContent = "";
        if (registerErrorMsg) registerErrorMsg.textContent = "";
      });
    }

    // Enviar Formulario de Login
    if (loginForm) {
      loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const userInput = document.getElementById("loginUsername")?.value;
        const passInput = document.getElementById("loginPassword")?.value;

        const res = authService.login(userInput, passInput);
        if (res.success) {
          soundManager.play("set-complete");
          if (loginErrorMsg) loginErrorMsg.textContent = "";
          this.handleSuccessfulAuth();
        } else {
          soundManager.play("tap");
          if (loginErrorMsg) loginErrorMsg.textContent = res.error || "Credenciales incorrectas.";
        }
      });
    }

    // Enviar Formulario de Registro
    if (registerForm) {
      registerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const userInput = document.getElementById("regUsername")?.value;
        const emailInput = document.getElementById("regEmail")?.value;
        const passInput = document.getElementById("regPassword")?.value;

        const res = authService.register(userInput, passInput, emailInput);
        if (res.success) {
          soundManager.play("set-complete");
          if (registerErrorMsg) registerErrorMsg.textContent = "";
          this.handleSuccessfulAuth();
        } else {
          soundManager.play("tap");
          if (registerErrorMsg) registerErrorMsg.textContent = res.error || "Error al registrarse.";
        }
      });
    }

    // Enlace de recuperación simulada
    if (linkForgot) {
      linkForgot.addEventListener("click", (e) => {
        e.preventDefault();
        soundManager.play("click");
        const userOrEmail = prompt("Ingresa tu nombre de usuario o correo electrónico registrado:");
        if (userOrEmail) {
          const res = authService.resetPassword(userOrEmail);
          alert(res.message || res.error);
        }
      });
    }
  }

  checkInitialAuthState() {
    const authViewport = document.getElementById("authViewport");
    if (!authService.isAuthenticated()) {
      // Mostrar pantalla de inicio de sesión si no hay usuario
      if (authViewport) authViewport.style.display = "flex";
      this.activeRoutine = null;
      this.isWorkoutActive = false;
      this.updateHeaderSessionPill();
    } else {
      // Usuario autenticado: ocultar login
      if (authViewport) authViewport.style.display = "none";
      // Regla estricta: primera vista obligatoria es Catálogo de Rutinas en reposo
      this.activeRoutine = null;
      this.isWorkoutActive = false;
      this.backToRoutinesGrid();
      this.updateHeaderSessionPill();
    }
  }

  handleSuccessfulAuth() {
    const authViewport = document.getElementById("authViewport");
    if (authViewport) {
      authViewport.style.opacity = "0";
      setTimeout(() => {
        authViewport.style.display = "none";
        authViewport.style.opacity = "1";
      }, 350);
    }

    // Regla estricta: Al iniciar sesión correctamente, la primera vista obligatoria
    // es el Catálogo de Rutinas Guardadas (cuadrícula mosaico) en reposo absoluto
    this.activeRoutine = null;
    this.isWorkoutActive = false;
    clearActiveWorkout();

    this.backToRoutinesGrid();
    this.updateHeaderSessionPill();
  }

  handleLogout() {
    soundManager.play("click");

    // Detener cualquier cronómetro o descanso
    workoutChronometer.stop();
    restTimer.stop();

    this.isWorkoutActive = false;
    this.activeRoutine = null;
    clearActiveWorkout();

    // Ocultar barra contextual y recuadro activo
    const activeBar = document.getElementById("routineActiveBar");
    if (activeBar) activeBar.style.display = "none";

    this.updateHeaderSessionPill();
    this.closeAllModals();

    // Cerrar sesión en el servicio
    authService.logout();

    // Mostrar login
    const authViewport = document.getElementById("authViewport");
    if (authViewport) {
      authViewport.style.display = "flex";
      authViewport.style.opacity = "1";
    }
  }

  // ----------------------------------------------------
  // 2. BARRA SUPERIOR MINIMALISTA CONTEMPORÁNEA
  // ----------------------------------------------------
  setupMinimalHeader() {
    // 1. Marca: Ir a Mis Rutinas
    const brandBtn = document.getElementById("brandBtn");
    if (brandBtn) {
      brandBtn.addEventListener("click", () => {
        this.closeAllModals();
        this.backToRoutinesGrid();
      });
    }

    // 2. Menú Desplegable Único (Menú, sin signos +)
    const btnMenu = document.getElementById("btnMenuTrigger");
    const menuDropdown = document.getElementById("menuDropdown");

    if (btnMenu && menuDropdown) {
      btnMenu.addEventListener("click", (e) => {
        e.stopPropagation();
        soundManager.play("click");
        const isOpen = menuDropdown.classList.contains("open");
        if (isOpen) {
          menuDropdown.classList.remove("open");
          btnMenu.classList.remove("active");
        } else {
          menuDropdown.classList.add("open");
          btnMenu.classList.add("active");
        }
      });

      // Opciones del Menú
      menuDropdown.querySelectorAll(".dropdown-item").forEach(item => {
        item.addEventListener("click", (e) => {
          e.stopPropagation();
          const action = e.currentTarget.dataset.action;
          soundManager.play("click");
          menuDropdown.classList.remove("open");
          btnMenu.classList.remove("active");

          if (action === "routines") {
            this.closeAllModals();
            this.backToRoutinesGrid();
          } else if (action === "new-routine") {
            this.closeAllModals();
            this.openNewRoutineModal();
          } else if (action === "catalog") {
            this.closeAllModals();
            this.openCatalogModal();
          } else if (action === "history") {
            this.closeAllModals();
            this.openHistoryModal();
          } else if (action === "profile") {
            this.closeAllModals();
            this.openProfileModal();
          } else if (action === "logout") {
            this.handleLogout();
          }
        });
      });

      // Clic fuera del menú lo cierra
      document.addEventListener("click", (e) => {
        if (!e.target.closest("#headerMenuWrapper")) {
          menuDropdown.classList.remove("open");
          btnMenu.classList.remove("active");
        }
      });
    }

    // 3. Recuadro de Sesión Activa (Centro)
    const headerSession = document.getElementById("headerActiveSession");
    if (headerSession) {
      headerSession.addEventListener("click", () => {
        this.returnToActiveWorkoutSession();
      });
    }

    // 4. Botón Único de Sonido (Derecha)
    this.setupMinimalSoundButton();

    // Barra Contextual de Rutina (Nivel 2)
    const btnBack = document.getElementById("btnBackToRoutines");
    if (btnBack) btnBack.addEventListener("click", () => this.backToRoutinesGrid());

    const btnStart = document.getElementById("btnStartWorkoutAction");
    if (btnStart) {
      btnStart.addEventListener("click", () => {
        this.startWorkoutSessionManual();
      });
    }

    const btnFinish = document.getElementById("btnFinishWorkoutEditorial");
    if (btnFinish) btnFinish.addEventListener("click", () => this.finishRoutineSession());
  }

  setupMinimalSoundButton() {
    const btnSound = document.getElementById("btnSoundMinimal");
    if (!btnSound) return;

    const iconOn = btnSound.querySelector(".icon-sound-on");
    const iconOff = btnSound.querySelector(".icon-sound-off");

    const syncSoundUI = (isSoundOn) => {
      if (isSoundOn) {
        btnSound.classList.remove("muted");
        btnSound.classList.add("active");
        if (iconOn) iconOn.style.display = "block";
        if (iconOff) iconOff.style.display = "none";
      } else {
        btnSound.classList.add("muted");
        btnSound.classList.remove("active");
        if (iconOn) iconOn.style.display = "none";
        if (iconOff) iconOff.style.display = "block";
      }
    };

    btnSound.addEventListener("click", () => {
      const isSoundOn = soundManager.toggle();
      syncSoundUI(isSoundOn);
    });

    syncSoundUI(soundManager.soundEnabled);
  }

  updateHeaderSessionPill() {
    const sessionBox = document.getElementById("headerActiveSession");
    const titleEl = document.getElementById("headerSessionTitle");
    const timeEl = document.getElementById("headerSessionTime");
    if (!sessionBox) return;

    if (this.isWorkoutActive && this.activeRoutine) {
      const formattedTime = workoutChronometer.format(workoutChronometer.getElapsed());
      const routineName = (this.activeRoutine.title || "RUTINA").toUpperCase();
      if (titleEl) titleEl.textContent = `${routineName} —`;
      if (timeEl) timeEl.textContent = formattedTime;
      sessionBox.style.display = "flex";
    } else {
      // Mientras no haya rutina activa iniciada, el centro permanece limpio
      sessionBox.style.display = "none";
      if (titleEl) titleEl.textContent = "";
      if (timeEl) timeEl.textContent = "00:00";
    }
  }

  // Regla Crítica: Regresar a la sesión activa desde cualquier módulo
  returnToActiveWorkoutSession() {
    soundManager.play("click");

    if (!this.isWorkoutActive || !this.activeRoutine) {
      return;
    }

    // 1. Cerrar todos los modales abiertos
    this.closeAllModals();

    // 2. Restaurar Nivel 2 en el collage si no estaba visible
    const activeBar = document.getElementById("routineActiveBar");
    const btnStart = document.getElementById("btnStartWorkoutAction");
    const btnFinish = document.getElementById("btnFinishWorkoutEditorial");
    const metricsCenter = document.getElementById("activeBarCenterMetrics");

    if (activeBar) activeBar.style.display = "flex";
    if (btnStart) btnStart.style.display = "none";
    if (btnFinish) btnFinish.style.display = "block";
    if (metricsCenter) metricsCenter.style.display = "flex";

    this.collage.renderExercises(this.activeRoutine, this.currentExerciseIndex);
    this.updateActiveRoutineMetrics();

    // 3. Abrir de inmediato el logger del ejercicio en turno con todo el progreso intacto
    const currentEx = this.activeRoutine.exercises[this.currentExerciseIndex] || this.activeRoutine.exercises[0];
    if (currentEx) {
      this.openSetLogger(currentEx, this.currentExerciseIndex);
    }
  }

  closeAllModals() {
    document.querySelectorAll(".modal-overlay").forEach(m => m.classList.remove("active"));
    const menuDropdown = document.getElementById("menuDropdown");
    const btnMenu = document.getElementById("btnMenuTrigger");
    if (menuDropdown) menuDropdown.classList.remove("open");
    if (btnMenu) btnMenu.classList.remove("active");
  }

  // ----------------------------------------------------
  // 3. BARRA DE ZOOM COMPACTA AUTO-OCULTABLE
  // [ − ]  80%  [ + ]  [ FIT ]
  // ----------------------------------------------------
  setupZoomDockAutohide() {
    const dock = document.getElementById("zoomDockAutohide");
    const btnOut = document.getElementById("btnZoomOut");
    const btnIn = document.getElementById("btnZoomIn");
    const btnFit = document.getElementById("btnZoomFit");
    const zoomVal = document.getElementById("dockZoomVal");

    let hideTimer = null;

    const showDock = () => {
      if (!dock) return;
      dock.classList.add("visible");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        dock.classList.remove("visible");
      }, 2500);
    };

    window.addEventListener("mousemove", (e) => {
      if (e.clientY >= window.innerHeight - 80) {
        showDock();
      }
    });

    window.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches[0].clientY >= window.innerHeight - 80) {
        showDock();
      }
    }, { passive: true });

    if (dock) {
      dock.addEventListener("mouseenter", () => {
        clearTimeout(hideTimer);
        dock.classList.add("visible");
      });
      dock.addEventListener("mouseleave", () => {
        hideTimer = setTimeout(() => dock.classList.remove("visible"), 2500);
      });
    }

    const updateDisplay = () => {
      if (zoomVal && this.collage) {
        zoomVal.textContent = `${Math.round(this.collage.currentZoom * 100)}%`;
      }
    };

    if (btnOut) {
      btnOut.addEventListener("click", () => {
        showDock();
        if (this.collage) {
          const next = Math.max(0.3, this.collage.currentZoom - 0.15);
          this.collage.setZoom(next);
          updateDisplay();
        }
      });
    }

    if (btnIn) {
      btnIn.addEventListener("click", () => {
        showDock();
        if (this.collage) {
          const next = Math.min(1.2, this.collage.currentZoom + 0.15);
          this.collage.setZoom(next);
          updateDisplay();
        }
      });
    }

    if (btnFit) {
      btnFit.addEventListener("click", () => {
        showDock();
        if (this.collage) {
          this.collage.setZoom("fit");
          updateDisplay();
        }
      });
    }
  }

  // ----------------------------------------------------
  // GESTIÓN DE RUTINAS Y SESIÓN ACTIVA (INICIO MANUAL)
  // ----------------------------------------------------
  openRoutineDetail(routine) {
    this.activeRoutine = JSON.parse(JSON.stringify(routine));

    // Inicializar series si no existían (soporte para regulares y superseries)
    (this.activeRoutine.exercises || []).forEach(ex => {
      if (ex.isSuperserie) {
        if (!ex.exerciseA.sets || ex.exerciseA.sets.length === 0) {
          ex.exerciseA.sets = [
            { setNumber: 1, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false },
            { setNumber: 2, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false },
            { setNumber: 3, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false }
          ];
        }
        if (!ex.exerciseB.sets || ex.exerciseB.sets.length === 0) {
          ex.exerciseB.sets = [
            { setNumber: 1, previousWeight: 0, weight: 15, unit: "kg", reps: 12, completed: false },
            { setNumber: 2, previousWeight: 0, weight: 15, unit: "kg", reps: 12, completed: false },
            { setNumber: 3, previousWeight: 0, weight: 15, unit: "kg", reps: 12, completed: false }
          ];
        }
      } else {
        if (!ex.sets || ex.sets.length === 0) {
          ex.sets = [
            { setNumber: 1, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false },
            { setNumber: 2, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false },
            { setNumber: 3, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false }
          ];
        }
      }
    });

    // Estado inicial de inspección: mostrar Nivel 2 pero NO arrancar el cronómetro aún
    const activeBar = document.getElementById("routineActiveBar");
    const barTitle = document.getElementById("activeRoutineBarTitle");
    const barMeta = document.getElementById("activeRoutineBarMeta");
    const btnStart = document.getElementById("btnStartWorkoutAction");
    const btnFinish = document.getElementById("btnFinishWorkoutEditorial");
    const metricsCenter = document.getElementById("activeBarCenterMetrics");

    if (activeBar) activeBar.style.display = "flex";
    if (barTitle) barTitle.textContent = routine.title;
    if (barMeta) {
      const totalEx = (routine.exercises || []).length;
      barMeta.textContent = `${totalEx} ejercicios • ~${Math.round(totalEx * 7)} min`;
    }

    // Si ya había una sesión iniciada para esta rutina, mostrar controles de sesión
    if (this.isWorkoutActive) {
      if (btnStart) btnStart.style.display = "none";
      if (btnFinish) btnFinish.style.display = "block";
      if (metricsCenter) metricsCenter.style.display = "flex";
    } else {
      // Estado en reposo: invitar a iniciar manualmente
      if (btnStart) btnStart.style.display = "block";
      if (btnFinish) btnFinish.style.display = "none";
      if (metricsCenter) metricsCenter.style.display = "none";
    }

    // Renderizar ejercicios de la rutina en el collage
    this.collage.renderExercises(this.activeRoutine, this.isWorkoutActive ? this.currentExerciseIndex : -1);
    this.updateHeaderSessionPill();
  }

  // Inicio manual de la rutina
  startWorkoutSessionManual() {
    if (!this.activeRoutine) return;
    soundManager.play("set-complete");

    this.isWorkoutActive = true;
    saveActiveWorkout(this.activeRoutine);

    // Ajustar barra contextual
    const btnStart = document.getElementById("btnStartWorkoutAction");
    const btnFinish = document.getElementById("btnFinishWorkoutEditorial");
    const metricsCenter = document.getElementById("activeBarCenterMetrics");

    if (btnStart) btnStart.style.display = "none";
    if (btnFinish) btnFinish.style.display = "block";
    if (metricsCenter) metricsCenter.style.display = "flex";

    // Iniciar cronómetro de sesión desde 00:00
    workoutChronometer.start(0, (sec, formatted) => {
      const timerChip = document.getElementById("activeRoutineTimer");
      if (timerChip) timerChip.textContent = formatted;
      if (this.activeRoutine) this.activeRoutine.elapsedSeconds = sec;
      this.updateHeaderSessionPill();
    });

    // Encontrar el primer ejercicio no completado
    let firstPendingIdx = this.activeRoutine.exercises.findIndex(ex => {
      if (ex.isSuperserie) {
        const doneA = (ex.exerciseA?.sets || []).every(s => s.completed);
        const doneB = (ex.exerciseB?.sets || []).every(s => s.completed);
        return !(doneA && doneB);
      }
      return !(ex.sets || []).every(s => s.completed);
    });
    if (firstPendingIdx < 0) firstPendingIdx = 0;
    this.currentExerciseIndex = firstPendingIdx;

    // Actualizar cuadrícula y métricas
    this.collage.renderExercises(this.activeRoutine, this.currentExerciseIndex);
    this.updateActiveRoutineMetrics();
    this.updateHeaderSessionPill();

    // Abrir de inmediato el primer ejercicio para comenzar a registrar series
    const firstEx = this.activeRoutine.exercises[this.currentExerciseIndex];
    if (firstEx) {
      this.openSetLogger(firstEx, this.currentExerciseIndex);
    }
  }

  backToRoutinesGrid() {
    soundManager.play("click");
    const activeBar = document.getElementById("routineActiveBar");
    if (activeBar) activeBar.style.display = "none";

    const routines = getRoutines();
    this.collage.renderRoutines(routines);
  }

  updateActiveRoutineMetrics() {
    if (!this.activeRoutine || !this.activeRoutine.exercises) return;

    let totalVolumeKg = 0;
    let completedExercises = 0;
    const totalExercises = this.activeRoutine.exercises.length;

    this.activeRoutine.exercises.forEach(ex => {
      if (ex.isSuperserie) {
        const setsA = ex.exerciseA?.sets || [];
        const setsB = ex.exerciseB?.sets || [];
        const isDoneA = setsA.length > 0 && setsA.every(s => s.completed);
        const isDoneB = setsB.length > 0 && setsB.every(s => s.completed);
        if (isDoneA && isDoneB) completedExercises++;

        [...setsA, ...setsB].forEach(s => {
          if (s.completed) {
            const w = parseFloat(s.weight) || 0;
            const r = parseInt(s.reps, 10) || 0;
            const wKg = s.unit === "lb" ? w / 2.20462 : w;
            totalVolumeKg += wKg * r;
          }
        });
      } else {
        const isCompleted = (ex.sets || []).length > 0 && ex.sets.every(s => s.completed);
        if (isCompleted) completedExercises++;

        (ex.sets || []).forEach(s => {
          if (s.completed) {
            const w = parseFloat(s.weight) || 0;
            const r = parseInt(s.reps, 10) || 0;
            const wKg = s.unit === "lb" ? w / 2.20462 : w;
            totalVolumeKg += wKg * r;
          }
        });
      }
    });

    const volEl = document.getElementById("activeRoutineVolume");
    const progEl = document.getElementById("activeRoutineProgress");

    if (volEl) volEl.textContent = `${Math.round(totalVolumeKg).toLocaleString()} kg`;
    if (progEl) progEl.textContent = `${completedExercises} / ${totalExercises}`;
  }

  // ----------------------------------------------------
  // REPRODUCTOR DE VIDEO Y TÉCNICA DE EXERCEMUS
  // ----------------------------------------------------
  openVideoPlayer(exercise, title = null) {
    if (!exercise) return;
    soundManager.play("open");
    const modal = document.getElementById("videoPlayerModal");
    const titleEl = document.getElementById("videoPlayerTitle");
    const subtitleEl = document.getElementById("videoPlayerSubtitle");
    const viewport = document.getElementById("videoPlayerViewport");

    const exName = title || exercise.name_es || translateExercise(exercise.name) || exercise.name;
    if (titleEl) titleEl.textContent = exName;
    if (subtitleEl) subtitleEl.textContent = "Demostración Técnica • Exercemus";

    const videoInfo = getExerciseVideoInfo(exercise);
    if (viewport) {
      if (videoInfo && videoInfo.videoId) {
        viewport.innerHTML = `
          <iframe 
            src="${videoInfo.videoEmbedUrl}" 
            title="${exName}" 
            frameborder="0" 
            style="width: 100%; height: 100%; border: none;"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
            allowfullscreen>
          </iframe>
        `;
      } else {
        const directUrl = videoInfo ? videoInfo.directWatchUrl : `https://www.youtube.com/results?search_query=${encodeURIComponent("tecnica ejercicio " + exName)}`;
        viewport.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; gap: 1rem; padding: 2rem; text-align: center;">
            <p style="font-size: 13px; color: var(--color-gray-400);">No se encontró reproductor embebido directo para este ejercicio.</p>
            <a href="${directUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 8px; background: #FAFAFA; color: #050505; font-family: var(--font-mono); font-size: 11px; font-weight: 700; padding: 10px 18px; border-radius: 2px; text-decoration: none;">
              <span>Abrir Demostración en YouTube</span>
              <span>↗</span>
            </a>
          </div>
        `;
      }
    }

    if (modal) modal.classList.add("active");
  }

  setupVideoPlayerEvents() {
    const btnClose = document.getElementById("btnCloseVideoPlayer");
    const modal = document.getElementById("videoPlayerModal");
    if (btnClose && modal) {
      btnClose.addEventListener("click", () => {
        soundManager.play("close");
        modal.classList.remove("active");
        const viewport = document.getElementById("videoPlayerViewport");
        if (viewport) viewport.innerHTML = "";
      });
    }
  }

  // ----------------------------------------------------
  // NIVEL 3: PANEL DE REGISTRO ULTRA MINIMALISTA
  // ----------------------------------------------------
  openSetLogger(exercise, index) {
    this.loggerExercise = exercise;
    this.loggerExerciseIndex = index;
    soundManager.play("open");

    const modal = document.getElementById("setLoggerModal");
    const orderBadge = document.getElementById("loggerOrderBadge");
    const superserieBadge = document.getElementById("loggerSuperserieBadge");
    const nameEl = document.getElementById("loggerExerciseName");
    const muscleBadge = document.getElementById("loggerMuscleBadge");
    const targetBadge = document.getElementById("loggerTargetBadge");
    const restBadge = document.getElementById("loggerRestBadge");
    const imgEl = document.getElementById("loggerExerciseImg");
    const histText = document.getElementById("loggerHistoryText");
    const notesInput = document.getElementById("loggerExNotes");
    const btnVideo = document.getElementById("btnLoggerVideo");

    const orderStr = String(index + 1).padStart(2, '0');

    if (exercise.isSuperserie) {
      if (orderBadge) orderBadge.textContent = `Bloque ${orderStr}`;
      if (superserieBadge) superserieBadge.style.display = "inline-block";

      const nameA = exercise.exerciseA?.name_es || translateExercise(exercise.exerciseA?.name) || exercise.exerciseA?.name || "Ejercicio A";
      const nameB = exercise.exerciseB?.name_es || translateExercise(exercise.exerciseB?.name) || exercise.exerciseB?.name || "Ejercicio B";

      if (nameEl) {
        nameEl.innerHTML = `<span style="color: #fff;">${nameA}</span> <span style="color: #FF5500; font-size: 16px; margin: 0 4px;">+</span> <span style="color: #fff;">${nameB}</span>`;
      }

      const mA = (exercise.exerciseA?.primaryMuscles && exercise.exerciseA.primaryMuscles[0]) || "General";
      const mB = (exercise.exerciseB?.primaryMuscles && exercise.exerciseB.primaryMuscles[0]) || "General";
      if (muscleBadge) muscleBadge.textContent = `${mA} + ${mB}`;
      if (targetBadge) targetBadge.textContent = `${exercise.exerciseA?.sets?.length || 3} rondas`;
      if (restBadge) restBadge.textContent = `${exercise.restTime || 90}s desc final`;
      const fallbackSvgA = ExerciseFigure.getDataUri(exercise.exerciseA || exercise);
      if (imgEl) {
        imgEl.src = exercise.exerciseA?.image || fallbackSvgA;
        imgEl.onerror = () => { imgEl.src = fallbackSvgA; };
      }

      if (histText) {
        histText.textContent = exercise.notes
          ? `Nota: "${exercise.notes}"`
          : `Superserie sin descanso intermedio: Realiza ${nameA} y pasa de inmediato a ${nameB}. Al terminar ambas se activa el temporizador.`;
      }

      if (btnVideo) {
        btnVideo.onclick = () => {
          if (exercise.exerciseA?.detailUrl) {
            window.open(exercise.exerciseA.detailUrl, '_blank', 'noopener,noreferrer');
          } else {
            this.openVideoPlayer(exercise.exerciseA, `${nameA} & ${nameB}`);
          }
        };
      }
    } else {
      if (orderBadge) orderBadge.textContent = `Ejercicio ${orderStr}`;
      if (superserieBadge) superserieBadge.style.display = "none";

      const translatedName = exercise.name_es || translateExercise(exercise.name) || exercise.name;
      if (nameEl) nameEl.textContent = translatedName;
      if (muscleBadge) muscleBadge.textContent = ((exercise.primaryMuscles && exercise.primaryMuscles[0]) || exercise.muscleGroup || 'General');
      if (targetBadge) targetBadge.textContent = exercise.targetSetsReps || `${(exercise.sets || []).length} series × 10 reps`;
      if (restBadge) restBadge.textContent = `${exercise.restTime || 60}s desc`;
      const fallbackSvg = ExerciseFigure.getDataUri(exercise);
      if (imgEl) {
        imgEl.src = exercise.image || fallbackSvg;
        imgEl.onerror = () => { imgEl.src = fallbackSvg; };
      }

      if (histText) {
        histText.textContent = exercise.notes
          ? `Nota: "${exercise.notes}"`
          : `Controla el rango de movimiento completo con cadencia constante y respiración rítmica.`;
      }

      if (btnVideo) {
        btnVideo.onclick = () => {
          if (exercise.detailUrl) {
            window.open(exercise.detailUrl, '_blank', 'noopener,noreferrer');
          } else {
            this.openVideoPlayer(exercise, translatedName);
          }
        };
      }
    }

    if (notesInput) notesInput.value = exercise.notes || "";

    this.renderLoggerSetsTable();

    if (modal) modal.classList.add("active");
  }

  closeSetLogger() {
    soundManager.play("close");
    const modal = document.getElementById("setLoggerModal");
    if (modal) modal.classList.remove("active");
  }

  renderLoggerSetsTable() {
    const container = document.getElementById("loggerSetsRows");
    if (!container || !this.loggerExercise) return;

    if (this.loggerExercise.isSuperserie) {
      // Renderizar tabla dividida para Superserie (01A y 01B)
      const nameA = this.loggerExercise.exerciseA?.name_es || translateExercise(this.loggerExercise.exerciseA?.name) || "Ejercicio A";
      const nameB = this.loggerExercise.exerciseB?.name_es || translateExercise(this.loggerExercise.exerciseB?.name) || "Ejercicio B";
      const setsA = this.loggerExercise.exerciseA?.sets || [];
      const setsB = this.loggerExercise.exerciseB?.sets || [];

      let html = `
        <div class="superserie-logger-subheading">
          <div class="subheading-info">
            <span class="subheading-tag">01A</span>
            <span class="subheading-name">${nameA}</span>
          </div>
          <button type="button" class="btn-sub-video" data-target="A">▶ Video A</button>
        </div>
      `;

      html += setsA.map((set, sIdx) => `
        <div class="logger-set-row ${set.completed ? 'row-completed' : ''}" data-pair="A" data-sidx="${sIdx}">
          <span class="col-set-num tabular-nums">A#${set.setNumber}</span>
          <span class="col-set-prev tabular-nums">${set.previousWeight ? `${set.previousWeight} ${set.unit}` : '—'}</span>
          <input type="number" step="0.5" class="col-set-input input-weight tabular-nums" data-pair="A" data-sidx="${sIdx}" value="${set.weight || 0}" />
          <button type="button" class="btn-unit-editorial" data-pair="A" data-sidx="${sIdx}">${set.unit || 'kg'}</button>
          <input type="number" class="col-set-input input-reps tabular-nums" data-pair="A" data-sidx="${sIdx}" value="${set.reps || 10}" />
          <button type="button" class="btn-check-editorial ${set.completed ? 'checked' : ''}" data-pair="A" data-sidx="${sIdx}" title="Marcar parte A">
            ✓
          </button>
        </div>
      `).join('');

      html += `
        <div class="superserie-logger-subheading" style="margin-top: 1rem;">
          <div class="subheading-info">
            <span class="subheading-tag">01B</span>
            <span class="subheading-name">${nameB}</span>
          </div>
          <button type="button" class="btn-sub-video" data-target="B">▶ Video B</button>
        </div>
      `;

      html += setsB.map((set, sIdx) => `
        <div class="logger-set-row ${set.completed ? 'row-completed' : ''}" data-pair="B" data-sidx="${sIdx}">
          <span class="col-set-num tabular-nums">B#${set.setNumber}</span>
          <span class="col-set-prev tabular-nums">${set.previousWeight ? `${set.previousWeight} ${set.unit}` : '—'}</span>
          <input type="number" step="0.5" class="col-set-input input-weight tabular-nums" data-pair="B" data-sidx="${sIdx}" value="${set.weight || 0}" />
          <button type="button" class="btn-unit-editorial" data-pair="B" data-sidx="${sIdx}">${set.unit || 'kg'}</button>
          <input type="number" class="col-set-input input-reps tabular-nums" data-pair="B" data-sidx="${sIdx}" value="${set.reps || 10}" />
          <button type="button" class="btn-check-editorial ${set.completed ? 'checked' : ''}" data-pair="B" data-sidx="${sIdx}" title="Marcar parte B">
            ✓
          </button>
        </div>
      `).join('');

      container.innerHTML = html;

      // Botones de video individual en la superserie
      container.querySelectorAll(".btn-sub-video").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const target = e.currentTarget.dataset.target;
          const targetEx = target === "A" ? this.loggerExercise.exerciseA : this.loggerExercise.exerciseB;
          const targetName = target === "A" ? nameA : nameB;
          this.openVideoPlayer(targetEx, targetName);
        });
      });

      // Eventos de inputs y checks para superserie
      container.querySelectorAll(".input-weight").forEach(inp => {
        inp.addEventListener("change", (e) => {
          const pair = e.target.dataset.pair;
          const sIdx = parseInt(e.target.dataset.sidx, 10);
          const list = pair === "A" ? this.loggerExercise.exerciseA.sets : this.loggerExercise.exerciseB.sets;
          list[sIdx].weight = parseFloat(e.target.value) || 0;
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          this.updateActiveRoutineMetrics();
        });
      });

      container.querySelectorAll(".input-reps").forEach(inp => {
        inp.addEventListener("change", (e) => {
          const pair = e.target.dataset.pair;
          const sIdx = parseInt(e.target.dataset.sidx, 10);
          const list = pair === "A" ? this.loggerExercise.exerciseA.sets : this.loggerExercise.exerciseB.sets;
          list[sIdx].reps = parseInt(e.target.value, 10) || 0;
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          this.updateActiveRoutineMetrics();
        });
      });

      container.querySelectorAll(".btn-unit-editorial").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const pair = e.currentTarget.dataset.pair;
          const sIdx = parseInt(e.currentTarget.dataset.sidx, 10);
          const list = pair === "A" ? this.loggerExercise.exerciseA.sets : this.loggerExercise.exerciseB.sets;
          const s = list[sIdx];
          soundManager.play("tap");
          if (s.unit === "kg") {
            s.unit = "lb";
            s.weight = Math.round(s.weight * 2.20462 * 10) / 10;
          } else {
            s.unit = "kg";
            s.weight = Math.round((s.weight / 2.20462) * 10) / 10;
          }
          this.renderLoggerSetsTable();
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          this.updateActiveRoutineMetrics();
        });
      });

      container.querySelectorAll(".btn-check-editorial").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const pair = e.currentTarget.dataset.pair;
          const sIdx = parseInt(e.currentTarget.dataset.sidx, 10);
          const targetList = pair === "A" ? this.loggerExercise.exerciseA.sets : this.loggerExercise.exerciseB.sets;
          const otherList = pair === "A" ? this.loggerExercise.exerciseB.sets : this.loggerExercise.exerciseA.sets;

          const s = targetList[sIdx];
          s.completed = !s.completed;

          if (s.completed) {
            soundManager.play("set-complete");
            // Si ambas series de la ronda están completadas, activar el descanso del bloque
            const otherCompleted = otherList[sIdx]?.completed;
            if (otherCompleted) {
              this.triggerDockRestTimer(this.loggerExercise.restTime || 90);
            }
          } else {
            soundManager.play("tap");
          }

          this.renderLoggerSetsTable();
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          this.updateActiveRoutineMetrics();
        });
      });

    } else {
      // Renderizar tabla ultra limpia para ejercicio regular
      container.innerHTML = (this.loggerExercise.sets || []).map((set, sIdx) => `
        <div class="logger-set-row ${set.completed ? 'row-completed' : ''}" data-sidx="${sIdx}">
          <span class="col-set-num tabular-nums">#${set.setNumber}</span>
          <span class="col-set-prev tabular-nums">${set.previousWeight ? `${set.previousWeight} ${set.unit}` : '—'}</span>
          <input type="number" step="0.5" class="col-set-input input-weight tabular-nums" data-sidx="${sIdx}" value="${set.weight || 0}" />
          <button type="button" class="btn-unit-editorial" data-sidx="${sIdx}">${set.unit || 'kg'}</button>
          <input type="number" class="col-set-input input-reps tabular-nums" data-sidx="${sIdx}" value="${set.reps || 10}" />
          <button type="button" class="btn-check-editorial ${set.completed ? 'checked' : ''}" data-sidx="${sIdx}" title="Marcar como hecha">
            ✓
          </button>
        </div>
      `).join('');

      container.querySelectorAll(".input-weight").forEach(inp => {
        inp.addEventListener("change", (e) => {
          const sIdx = parseInt(e.target.dataset.sidx, 10);
          this.loggerExercise.sets[sIdx].weight = parseFloat(e.target.value) || 0;
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          this.updateActiveRoutineMetrics();
        });
      });

      container.querySelectorAll(".input-reps").forEach(inp => {
        inp.addEventListener("change", (e) => {
          const sIdx = parseInt(e.target.dataset.sidx, 10);
          this.loggerExercise.sets[sIdx].reps = parseInt(e.target.value, 10) || 0;
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          this.updateActiveRoutineMetrics();
        });
      });

      container.querySelectorAll(".btn-unit-editorial").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const sIdx = parseInt(e.currentTarget.dataset.sidx, 10);
          const s = this.loggerExercise.sets[sIdx];
          soundManager.play("tap");
          if (s.unit === "kg") {
            s.unit = "lb";
            s.weight = Math.round(s.weight * 2.20462 * 10) / 10;
          } else {
            s.unit = "kg";
            s.weight = Math.round((s.weight / 2.20462) * 10) / 10;
          }
          this.renderLoggerSetsTable();
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          this.updateActiveRoutineMetrics();
        });
      });

      container.querySelectorAll(".btn-check-editorial").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const sIdx = parseInt(e.currentTarget.dataset.sidx, 10);
          const s = this.loggerExercise.sets[sIdx];
          s.completed = !s.completed;

          if (s.completed) {
            soundManager.play("set-complete");
            this.triggerDockRestTimer(this.loggerExercise.restTime || 60);
          } else {
            soundManager.play("tap");
          }

          this.renderLoggerSetsTable();
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          this.updateActiveRoutineMetrics();
        });
      });
    }
  }

  triggerDockRestTimer(seconds) {
    const dock = document.getElementById("loggerRestDock");
    const digits = document.getElementById("loggerRestTime");
    if (dock) dock.style.display = "flex";

    restTimer.start(seconds, (remSec) => {
      if (digits) digits.textContent = restTimer.formatTime(remSec);
    }, () => {
      if (dock) dock.style.display = "none";
    });
  }

  saveAndNextExercise() {
    if (!this.activeRoutine || !this.loggerExercise) return;

    soundManager.play("set-complete");

    // Guardar nota
    const notesInput = document.getElementById("loggerExNotes");
    if (notesInput) {
      this.loggerExercise.notes = notesInput.value.trim();
    }

    if (this.loggerExercise.isSuperserie) {
      const setsA = this.loggerExercise.exerciseA.sets || [];
      const setsB = this.loggerExercise.exerciseB.sets || [];
      const hasAnyA = setsA.some(s => s.completed);
      const hasAnyB = setsB.some(s => s.completed);
      if (!hasAnyA) setsA.forEach(s => s.completed = true);
      if (!hasAnyB) setsB.forEach(s => s.completed = true);
    } else {
      const hasAnyCompleted = (this.loggerExercise.sets || []).some(s => s.completed);
      if (!hasAnyCompleted) {
        (this.loggerExercise.sets || []).forEach(s => s.completed = true);
      }
    }

    if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
    this.closeSetLogger();

    // Actualizar métricas
    this.updateActiveRoutineMetrics();

    // Determinar siguiente ejercicio
    const nextIdx = this.loggerExerciseIndex + 1;
    if (nextIdx < this.activeRoutine.exercises.length) {
      this.currentExerciseIndex = nextIdx;
      this.collage.renderExercises(this.activeRoutine, nextIdx);

      setTimeout(() => {
        this.openSetLogger(this.activeRoutine.exercises[nextIdx], nextIdx);
      }, 300);
    } else {
      this.collage.renderExercises(this.activeRoutine, -1);
      alert("Completaste todos los ejercicios del programa. Puedes pulsar 'Terminar Rutina' para guardar tu sesión.");
    }
  }

  finishRoutineSession() {
    if (!this.activeRoutine) return;

    workoutChronometer.stop();
    restTimer.stop();
    soundManager.play("set-complete");

    const elapsed = workoutChronometer.getElapsed() || 60;
    const heatmap = calculateWorkoutMuscleHeatmap(this.activeRoutine);

    let totalVolumeKg = 0;
    let completedSets = 0;
    let totalSets = 0;

    const exercisesSummary = [];

    (this.activeRoutine.exercises || []).forEach(ex => {
      if (ex.isSuperserie) {
        const listA = ex.exerciseA?.sets || [];
        const listB = ex.exerciseB?.sets || [];
        const doneA = listA.filter(s => s.completed);
        const doneB = listB.filter(s => s.completed);

        completedSets += (doneA.length + doneB.length);
        totalSets += (listA.length + listB.length);

        const calcVol = (list) => {
          let best = "—";
          if (list.length > 0) {
            const maxS = list.reduce((p, c) => (c.weight > p.weight ? c : p), list[0]);
            best = `${maxS.weight} ${maxS.unit} × ${maxS.reps} reps`;
            list.forEach(s => {
              const wKg = s.unit === "lb" ? s.weight / 2.20462 : s.weight;
              totalVolumeKg += wKg * s.reps;
            });
          }
          return best;
        };

        const bestA = calcVol(doneA);
        const bestB = calcVol(doneB);

        const nameA = ex.exerciseA?.name_es || translateExercise(ex.exerciseA?.name) || ex.exerciseA?.name;
        const nameB = ex.exerciseB?.name_es || translateExercise(ex.exerciseB?.name) || ex.exerciseB?.name;

        exercisesSummary.push({
          name: `${nameA} (Superserie)`,
          setsCompleted: doneA.length,
          totalSets: listA.length,
          bestWeight: bestA,
          notes: ex.notes || ""
        });

        exercisesSummary.push({
          name: `${nameB} (Superserie)`,
          setsCompleted: doneB.length,
          totalSets: listB.length,
          bestWeight: bestB,
          notes: ""
        });

      } else {
        const done = (ex.sets || []).filter(s => s.completed);
        completedSets += done.length;
        totalSets += (ex.sets || []).length;

        let bestW = "—";
        if (done.length > 0) {
          const maxS = done.reduce((p, c) => (c.weight > p.weight ? c : p), done[0]);
          bestW = `${maxS.weight} ${maxS.unit} × ${maxS.reps} reps`;
          done.forEach(s => {
            const wKg = s.unit === "lb" ? s.weight / 2.20462 : s.weight;
            totalVolumeKg += wKg * s.reps;
          });
        }

        exercisesSummary.push({
          name: ex.name_es || translateExercise(ex.name) || ex.name,
          setsCompleted: done.length,
          totalSets: (ex.sets || []).length,
          bestWeight: bestW,
          notes: ex.notes || ""
        });
      }
    });

    const workoutPost = {
      id: `post_${Date.now()}`,
      routineId: this.activeRoutine.id,
      routineTitle: this.activeRoutine.title,
      gymName: this.activeRoutine.gymName || "Gimnasio Principal",
      date: new Date().toISOString(),
      durationSeconds: elapsed,
      formattedDuration: workoutChronometer.format(elapsed),
      totalVolumeKg: Math.round(totalVolumeKg),
      totalVolumeLb: Math.round(totalVolumeKg * 2.20462),
      completedSetsCount: completedSets,
      totalSetsCount: totalSets,
      heatmap: heatmap,
      exercisesSummary: exercisesSummary
    };

    this.pendingWorkoutPost = workoutPost;

    // Poblar modal de resumen editorial con los 3 datos clave
    const durEl = document.getElementById("summaryDurationAndSets");
    if (durEl) durEl.textContent = `${workoutPost.formattedDuration} MIN • ${completedSets} SERIES`;

    const heroKg = document.getElementById("summaryTotalKgHero");
    if (heroKg) heroKg.textContent = Math.round(totalVolumeKg).toLocaleString();

    const anatomyMount = document.getElementById("summaryAnatomyMount");
    if (anatomyMount) {
      anatomyMount.innerHTML = `
        <div style="display: flex; gap: 20px; justify-content: center; width: 100%;">
          <div style="width: 120px; height: 190px;">
            ${renderBodySvg({ view: "front", highlightMuscles: heatmap, monochrome: true })}
          </div>
          <div style="width: 120px; height: 190px;">
            ${renderBodySvg({ view: "back", highlightMuscles: heatmap, monochrome: true })}
          </div>
        </div>
      `;
    }

    const musclesList = document.getElementById("summaryMusclesList");
    if (musclesList) {
      const activeMuscles = Object.entries(heatmap)
        .filter(([_, val]) => val > 0)
        .map(([key, _]) => translateMuscle(key));
      const uniqueMuscles = [...new Set(activeMuscles)];
      musclesList.innerHTML = uniqueMuscles.length > 0
        ? uniqueMuscles.map(m => `<span class="summary-muscle-pill">${m}</span>`).join('')
        : '<span class="summary-muscle-pill">Cuerpo Completo</span>';
    }

    // Ocultar barra de rutina activa y estado
    clearActiveWorkout();
    this.isWorkoutActive = false;
    this.activeRoutine = null;

    const activeBar = document.getElementById("routineActiveBar");
    if (activeBar) activeBar.style.display = "none";
    this.updateHeaderSessionPill();

    // Abrir Modal de Resumen Minimalista
    const summaryModal = document.getElementById("workoutSummaryModal");
    if (summaryModal) {
      summaryModal.classList.add("active");
    }
  }

  setupSummaryModalEvents() {
    const summaryModal = document.getElementById("workoutSummaryModal");
    const btnSaveClose = document.getElementById("btnSummarySaveAndClose");
    const btnClose = document.getElementById("btnCloseSummaryModal");

    const handleClose = () => {
      soundManager.play("tap");
      if (this.pendingWorkoutPost) {
        saveWorkoutPost(this.pendingWorkoutPost);
        this.pendingWorkoutPost = null;
      }
      if (summaryModal) summaryModal.classList.remove("active");
      this.collage.renderRoutines(getRoutines());
    };

    if (btnSaveClose) btnSaveClose.addEventListener("click", handleClose);
    if (btnClose) btnClose.addEventListener("click", handleClose);
  }

  setupSetLoggerEvents() {
    const btnClose = document.getElementById("btnCloseSetLogger");
    const backdrop = document.getElementById("setLoggerBackdrop");
    const btnSaveNext = document.getElementById("btnSaveAndNext");

    if (btnClose) btnClose.addEventListener("click", () => this.closeSetLogger());
    if (backdrop) backdrop.addEventListener("click", () => this.closeSetLogger());
    if (btnSaveNext) btnSaveNext.addEventListener("click", () => this.saveAndNextExercise());

    // Agregar serie
    const btnAddSet = document.getElementById("btnLoggerAddSet");
    if (btnAddSet) {
      btnAddSet.addEventListener("click", () => {
        if (!this.loggerExercise) return;
        soundManager.play("tap");

        if (this.loggerExercise.isSuperserie) {
          const lastA = this.loggerExercise.exerciseA.sets[this.loggerExercise.exerciseA.sets.length - 1];
          const lastB = this.loggerExercise.exerciseB.sets[this.loggerExercise.exerciseB.sets.length - 1];
          const nextNum = (this.loggerExercise.exerciseA.sets.length || 0) + 1;

          this.loggerExercise.exerciseA.sets.push({
            setNumber: nextNum,
            previousWeight: lastA?.weight || 0,
            weight: lastA?.weight || 20,
            unit: lastA?.unit || "kg",
            reps: lastA?.reps || 10,
            completed: false
          });

          this.loggerExercise.exerciseB.sets.push({
            setNumber: nextNum,
            previousWeight: lastB?.weight || 0,
            weight: lastB?.weight || 15,
            unit: lastB?.unit || "kg",
            reps: lastB?.reps || 12,
            completed: false
          });
        } else {
          const last = this.loggerExercise.sets[this.loggerExercise.sets.length - 1];
          this.loggerExercise.sets.push({
            setNumber: this.loggerExercise.sets.length + 1,
            previousWeight: last?.weight || 0,
            weight: last?.weight || 20,
            unit: last?.unit || "kg",
            reps: last?.reps || 10,
            completed: false
          });
        }

        this.renderLoggerSetsTable();
        if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
      });
    }

    // Eliminar serie
    const btnRemSet = document.getElementById("btnLoggerRemoveSet");
    if (btnRemSet) {
      btnRemSet.addEventListener("click", () => {
        if (!this.loggerExercise) return;
        soundManager.play("tap");

        if (this.loggerExercise.isSuperserie) {
          if (this.loggerExercise.exerciseA.sets.length > 1) {
            this.loggerExercise.exerciseA.sets.pop();
            this.loggerExercise.exerciseB.sets.pop();
          }
        } else {
          if (this.loggerExercise.sets.length > 1) {
            this.loggerExercise.sets.pop();
          }
        }

        this.renderLoggerSetsTable();
        if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
      });
    }

    // Controles de descanso minimalistas (-15s, Pausar/Reanudar, +15s, Omitir)
    const btnM15 = document.getElementById("btnRestMinus15");
    const btnP15 = document.getElementById("btnRestPlus15");
    const btnPause = document.getElementById("btnRestTogglePause");
    const btnSkip = document.getElementById("btnRestSkip");

    if (btnM15) {
      btnM15.addEventListener("click", () => {
        soundManager.play("tap");
        restTimer.addSeconds(-15);
      });
    }

    if (btnP15) {
      btnP15.addEventListener("click", () => {
        soundManager.play("tap");
        restTimer.addSeconds(15);
      });
    }

    if (btnPause) {
      btnPause.addEventListener("click", () => {
        soundManager.play("click");
        if (restTimer.isRunning) {
          restTimer.pause();
          btnPause.textContent = "Reanudar";
        } else {
          restTimer.resume();
          btnPause.textContent = "Pausar";
        }
      });
    }

    if (btnSkip) {
      btnSkip.addEventListener("click", () => {
        soundManager.play("click");
        restTimer.stop();
        const dock = document.getElementById("loggerRestDock");
        if (dock) dock.style.display = "none";
      });
    }
  }

  // ----------------------------------------------------
  // 4. CATÁLOGO EN MOSAICO & DETALLE DE EXERCEMUS
  // ----------------------------------------------------
  setupCatalogModal() {
    const modal = document.getElementById("catalogModal");
    const btnClose = document.getElementById("btnCloseCatalog");
    const searchInput = document.getElementById("catalogSearchInput");
    const filtersRow = document.getElementById("catalogFiltersRow");

    const detailModal = document.getElementById("exerciseDetailModal");
    const btnCloseDetail = document.getElementById("btnCloseExerciseDetail");
    const btnAddToRoutine = document.getElementById("btnAddToCurrentRoutine");

    if (btnClose) btnClose.addEventListener("click", () => modal.classList.remove("active"));
    if (btnCloseDetail) {
      btnCloseDetail.addEventListener("click", () => {
        detailModal.classList.remove("active");
        const vc = document.getElementById("detailVideoContainer");
        if (vc) vc.innerHTML = "";
      });
    }

    // Delegación única de clics en el mosaico del catálogo
    const catalogContainer = document.getElementById("catalogResultsContainer");
    if (catalogContainer) {
      catalogContainer.addEventListener("click", (e) => {
        const tile = e.target.closest(".catalog-tile");
        if (!tile) return;
        const exId = tile.dataset.exerciseId;
        const ex = EXERCISES.find(item => item.id === exId);
        if (ex) {
          this.openExerciseDetail(ex);
        }
      });
    }

    // Botón minimalista "Cargar más ejercicios" (bloques de 24)
    const btnLoadMore = document.getElementById("btnCatalogLoadMore");
    if (btnLoadMore) {
      btnLoadMore.addEventListener("click", () => {
        soundManager.play("click");
        this.appendCatalogBatch();
      });
    }

    // Scroll infinito progresivo con IntersectionObserver sobre la barra de paginación
    const scrollArea = document.getElementById("catalogScrollArea");
    const paginationBar = document.getElementById("catalogPaginationBar");
    if (scrollArea && paginationBar && typeof IntersectionObserver !== "undefined") {
      this.catalogObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && this.catalogRenderedCount < this.catalogFilteredList.length) {
              this.appendCatalogBatch();
            }
          }
        },
        { root: scrollArea, rootMargin: "220px 0px", threshold: 0.01 }
      );
      this.catalogObserver.observe(paginationBar);
    }

    // Evento para añadir ejercicio desde el diseñador de rutinas
    window.addEventListener("open-catalog-for-builder", (e) => {
      this.builderCallback = e.detail?.onSelect || null;
      this.openCatalogModal();
    });

    // Filtros de categoría muscular
    // Filtros por Grupo Muscular en Español
    const muscleFiltersRow = document.getElementById("catalogMuscleFiltersRow");
    if (muscleFiltersRow) {
      muscleFiltersRow.querySelectorAll(".btn-filter-tag").forEach(btn => {
        btn.addEventListener("click", (e) => {
          soundManager.play("click");
          muscleFiltersRow.querySelectorAll(".btn-filter-tag").forEach(b => b.classList.remove("active"));
          e.currentTarget.classList.add("active");
          this.catalogSelectedMuscle = e.currentTarget.dataset.muscle || 'all';
          this.renderCatalogResults();
        });
      });
    }

    // Filtros por Equipamiento
    const equipmentFiltersRow = document.getElementById("catalogEquipmentFiltersRow");
    if (equipmentFiltersRow) {
      equipmentFiltersRow.querySelectorAll(".btn-filter-tag-micro").forEach(btn => {
        btn.addEventListener("click", (e) => {
          soundManager.play("click");
          equipmentFiltersRow.querySelectorAll(".btn-filter-tag-micro").forEach(b => b.classList.remove("active"));
          e.currentTarget.classList.add("active");
          this.catalogSelectedEquipment = e.currentTarget.dataset.equipment || 'all';
          this.renderCatalogResults();
        });
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        clearTimeout(this.catalogSearchDebounce);
        this.catalogSearchDebounce = setTimeout(() => this.renderCatalogResults(), 120);
      });
    }

    // Botón "Añadir a Rutina" desde el modal de detalle
    if (btnAddToRoutine) {
      btnAddToRoutine.addEventListener("click", () => {
        if (!this.selectedExerciseForDetail) return;
        soundManager.play("click");

        // Si venimos del constructor de nueva rutina
        if (this.builderCallback) {
          this.builderCallback(this.selectedExerciseForDetail);
          this.builderCallback = null;
          if (detailModal) detailModal.classList.remove("active");
          if (modal) modal.classList.remove("active");
          return;
        }

        const fallbackSvg = ExerciseFigure.getDataUri(this.selectedExerciseForDetail);
        const exToAdd = {
          id: this.selectedExerciseForDetail.id,
          name: this.selectedExerciseForDetail.name,
          englishName: this.selectedExerciseForDetail.englishName || "",
          primaryMuscles: this.selectedExerciseForDetail.muscles || [this.selectedExerciseForDetail.muscleGroup || "General"],
          muscleGroup: this.selectedExerciseForDetail.muscleGroup || "General",
          equipment: this.selectedExerciseForDetail.equipment || "Mancuernas",
          image: this.selectedExerciseForDetail.image || fallbackSvg,
          restTime: this.selectedExerciseForDetail.default_rest || 60,
          targetSetsReps: `3 series × 10 reps`,
          notes: this.selectedExerciseForDetail.detailUrl || "",
          sets: [
            { setNumber: 1, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false },
            { setNumber: 2, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false },
            { setNumber: 3, previousWeight: 0, weight: 20, unit: "kg", reps: 10, completed: false }
          ]
        };

        const routineSelect = document.getElementById("detailSelectRoutine");
        const selectedValue = routineSelect ? routineSelect.value : "active";
        const feedbackEl = document.getElementById("detailAddRoutineFeedback");

        let targetRoutineName = "";

        if (selectedValue === "active" && this.activeRoutine) {
          this.activeRoutine.exercises.push(exToAdd);
          if (this.isWorkoutActive) saveActiveWorkout(this.activeRoutine);
          saveRoutine(this.activeRoutine);
          this.updateActiveRoutineMetrics();
          if (this.currentView === "routine") {
            this.collage.renderExercises(this.activeRoutine, this.currentExerciseIndex);
          }
          targetRoutineName = this.activeRoutine.title;
        } else {
          const routines = getRoutines();
          const routine = routines.find(r => r.id === selectedValue) || routines[0];
          if (routine) {
            if (!routine.exercises) routine.exercises = [];
            routine.exercises.push(exToAdd);
            saveRoutine(routine);
            targetRoutineName = routine.title;
            if (this.activeRoutine && this.activeRoutine.id === routine.id) {
              this.activeRoutine = routine;
              if (this.currentView === "routine") {
                this.collage.renderExercises(this.activeRoutine, this.currentExerciseIndex);
              }
            }
          }
        }

        if (feedbackEl) {
          feedbackEl.textContent = `✓ Ejercicio añadido a "${targetRoutineName || 'la rutina'}".`;
          feedbackEl.style.display = "block";
        }
        soundManager.play("set-complete");

        setTimeout(() => {
          if (detailModal) detailModal.classList.remove("active");
          if (feedbackEl) feedbackEl.style.display = "none";
        }, 800);
      });
    }
  }

  openCatalogModal() {
    const modal = document.getElementById("catalogModal");
    if (modal) {
      modal.classList.add("active");
      this.renderCatalogResults();
    }
  }

  createCatalogTileElement(ex, idx) {
    const tile = document.createElement("div");
    tile.className = "catalog-tile";
    tile.dataset.exerciseId = ex.id;

    const orderStr = String(idx + 1).padStart(2, "0");
    const muscleText = (ex.muscles && ex.muscles.length > 0)
      ? ex.muscles.join(" • ")
      : (ex.muscleGroup || "General");

    // Contenedor de vista previa con fondo reservado (#0D0D0D) para evitar layout shift y parpadeo
    const mediaBox = document.createElement("div");
    mediaBox.className = "catalog-tile-media";

    const imgSrc = ex.hdImage || ex.image;
    if (imgSrc) {
      const img = document.createElement("img");
      img.src = imgSrc;
      img.alt = ex.name;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => {
        mediaBox.innerHTML = ExerciseFigure.getSvg(ex);
      }, { once: true });
      mediaBox.appendChild(img);
    } else {
      mediaBox.innerHTML = ExerciseFigure.getSvg(ex);
    }

    const gradient = document.createElement("div");
    gradient.className = "catalog-tile-gradient";

    const header = document.createElement("div");
    header.className = "catalog-tile-header";

    const orderSpan = document.createElement("span");
    orderSpan.className = "catalog-tile-order";
    orderSpan.textContent = orderStr;

    const equipSpan = document.createElement("span");
    equipSpan.className = "catalog-tile-muscle";
    equipSpan.textContent = ex.equipment || "Peso corporal";

    header.appendChild(orderSpan);
    header.appendChild(equipSpan);

    const footer = document.createElement("div");
    footer.className = "catalog-tile-footer";

    const titleEl = document.createElement("h4");
    titleEl.className = "catalog-tile-name";
    titleEl.textContent = ex.name;

    const actionSpan = document.createElement("span");
    actionSpan.className = "catalog-tile-action";
    actionSpan.textContent = `${muscleText} →`;

    footer.appendChild(titleEl);
    footer.appendChild(actionSpan);

    tile.appendChild(mediaBox);
    tile.appendChild(gradient);
    tile.appendChild(header);
    tile.appendChild(footer);

    return tile;
  }

  renderCatalogResults() {
    const searchInput = document.getElementById("catalogSearchInput");
    const container = document.getElementById("catalogResultsContainer");
    const scrollArea = document.getElementById("catalogScrollArea");
    const countEl = document.getElementById("catalogCountDisplay");
    const paginationBar = document.getElementById("catalogPaginationBar");
    if (!container) return;

    const query = searchInput?.value || "";
    const muscle = this.catalogSelectedMuscle || "all";
    const equipment = this.catalogSelectedEquipment || "all";
    const allResults = searchExercises(query, muscle, equipment);

    this.catalogFilteredList = allResults;
    this.catalogRenderedCount = 0;

    if (countEl) {
      countEl.textContent = `${allResults.length.toLocaleString("es-ES")} ${allResults.length === 1 ? "ejercicio" : "ejercicios"} • SmartWorkout`;
    }

    if (scrollArea) {
      scrollArea.scrollTop = 0;
    }

    container.innerHTML = "";

    if (allResults.length === 0) {
      if (paginationBar) paginationBar.style.display = "none";
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; color: var(--color-gray-400); padding: 3rem 1rem;">
          <p style="font-family: var(--font-mono); font-size: 12px; color: var(--color-white); margin-bottom: 6px;">No se encontraron ejercicios</p>
          <p style="font-size: 11px;">Prueba con otro término de búsqueda o selecciona otra categoría.</p>
        </div>
      `;
      return;
    }

    // Cargar únicamente el primer bloque de 24 ejercicios (sin saturar el DOM)
    this.appendCatalogBatch();
  }

  appendCatalogBatch() {
    const container = document.getElementById("catalogResultsContainer");
    const paginationBar = document.getElementById("catalogPaginationBar");
    const paginationMeta = document.getElementById("catalogPaginationMeta");
    const btnLoadMore = document.getElementById("btnCatalogLoadMore");
    if (!container) return;

    const total = this.catalogFilteredList.length;
    const start = this.catalogRenderedCount;
    if (start >= total) {
      if (paginationBar) paginationBar.style.display = "none";
      return;
    }

    const end = Math.min(start + this.catalogPageSize, total);
    const fragment = document.createDocumentFragment();

    for (let i = start; i < end; i++) {
      fragment.appendChild(this.createCatalogTileElement(this.catalogFilteredList[i], i));
    }

    container.appendChild(fragment);
    this.catalogRenderedCount = end;

    if (paginationBar) {
      const remaining = total - end;
      if (remaining > 0) {
        paginationBar.style.display = "flex";
        if (paginationMeta) {
          paginationMeta.textContent = `Mostrando ${end} de ${total.toLocaleString("es-ES")} ejercicios`;
        }
        if (btnLoadMore) {
          const nextBatch = Math.min(this.catalogPageSize, remaining);
          btnLoadMore.textContent = `Cargar más ejercicios (+${nextBatch})`;
        }
      } else {
        paginationBar.style.display = "none";
      }
    }
  }

  renderDetailMedia(ex, forceVector = false) {
    const videoContainer = document.getElementById("detailVideoContainer");
    if (!videoContainer) return;

    videoContainer.innerHTML = "";

    const mediaUrl = ex.videoUrl || ex.mediaUrl || "";
    const isVideo = /\.(mp4|webm)(\?.*)?$/i.test(mediaUrl);
    const imageUrl = ex.hdImage || ex.image || "";
    const hasExternalMedia = isVideo || Boolean(imageUrl);

    const mountVectorFallback = () => {
      videoContainer.innerHTML = ExerciseFigure.getSvg(ex, { width: 480, height: 300 });
      const badge = document.createElement("span");
      badge.className = "detail-media-badge";
      badge.textContent = "VECTOR SVG HD";
      videoContainer.appendChild(badge);

      if (hasExternalMedia) {
        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "detail-media-toggle-btn";
        toggleBtn.textContent = isVideo ? "Ver Animación HD" : "Ver Imagen HD";
        toggleBtn.addEventListener("click", () => this.renderDetailMedia(ex, false));
        videoContainer.appendChild(toggleBtn);
      }
    };

    if (forceVector || !hasExternalMedia) {
      mountVectorFallback();
      return;
    }

    if (isVideo) {
      const video = document.createElement("video");
      video.autoplay = true;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute("autoplay", "");
      video.setAttribute("loop", "");
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.preload = "auto";
      if (imageUrl) video.poster = imageUrl;

      const source = document.createElement("source");
      source.src = mediaUrl;
      source.type = mediaUrl.toLowerCase().includes(".webm") ? "video/webm" : "video/mp4";
      video.appendChild(source);

      video.addEventListener("error", () => mountVectorFallback(), { once: true });
      source.addEventListener("error", () => mountVectorFallback(), { once: true });

      videoContainer.appendChild(video);
      video.play().catch(() => {});

      const badge = document.createElement("span");
      badge.className = "detail-media-badge";
      badge.textContent = "ANIMACIÓN HD";
      videoContainer.appendChild(badge);
    } else if (imageUrl) {
      const img = document.createElement("img");
      img.src = imageUrl;
      img.alt = ex.name;
      img.decoding = "async";
      img.addEventListener("error", () => mountVectorFallback(), { once: true });
      videoContainer.appendChild(img);

      const badge = document.createElement("span");
      badge.className = "detail-media-badge";
      badge.textContent = "IMAGEN HD";
      videoContainer.appendChild(badge);
    }

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "detail-media-toggle-btn";
    toggleBtn.textContent = "Vista Vectorial";
    toggleBtn.addEventListener("click", () => this.renderDetailMedia(ex, true));
    videoContainer.appendChild(toggleBtn);
  }

  openExerciseDetail(ex) {
    this.selectedExerciseForDetail = ex;
    soundManager.play("open");

    const detailModal = document.getElementById("exerciseDetailModal");
    const muscleEl = document.getElementById("detailExMuscleGroup");
    const nameEl = document.getElementById("detailExName");
    const englishNameEl = document.getElementById("detailExEnglishName");
    const musclesRow = document.getElementById("detailMusclesRow");
    const equipmentRow = document.getElementById("detailEquipmentRow");
    const instructionsSection = document.getElementById("detailInstructionsSection");
    const instructionsList = document.getElementById("detailInstructionsList");
    const tipsSection = document.getElementById("detailTipsSection");
    const tipsList = document.getElementById("detailTipsList");
    const descriptionText = document.getElementById("detailDescriptionText");
    const guideLink = document.getElementById("linkTechnicalGuide");
    const routineSelect = document.getElementById("detailSelectRoutine");
    const feedbackEl = document.getElementById("detailAddRoutineFeedback");

    if (feedbackEl) feedbackEl.style.display = "none";

    // Poblar selector de rutinas
    if (routineSelect) {
      const routines = getRoutines();
      let optionsHtml = "";
      if (this.activeRoutine) {
        optionsHtml += `<option value="active">● Rutina en pantalla: ${this.activeRoutine.title}</option>`;
      }
      routines.forEach(r => {
        if (!this.activeRoutine || r.id !== this.activeRoutine.id) {
          optionsHtml += `<option value="${r.id}">${r.title} (${(r.exercises || []).length} ej.)</option>`;
        }
      });
      if (!optionsHtml) {
        optionsHtml = `<option value="" disabled>No hay rutinas creadas</option>`;
      }
      routineSelect.innerHTML = optionsHtml;
    }

    const musclesText = (ex.muscles && ex.muscles.length > 0) ? ex.muscles.join(" • ") : (ex.muscleGroup || "General");
    if (muscleEl) muscleEl.textContent = `${musclesText} • ${ex.equipment || "General"}`;
    if (nameEl) nameEl.textContent = ex.name;
    if (englishNameEl) englishNameEl.textContent = ex.englishName ? `[${ex.englishName}]` : "";

    // Reproductor HD (Video MP4 en bucle silencioso / Imagen HD / Respaldo Vectorial SVG)
    this.renderDetailMedia(ex, false);

    // Músculos
    if (musclesRow) {
      const allMuscles = ex.muscles && ex.muscles.length > 0 ? ex.muscles : [ex.muscleGroup || "General"];
      musclesRow.innerHTML = allMuscles.map(m => `<span class="detail-tag">${m}</span>`).join("");
    }

    // Equipamiento y Categoría
    if (equipmentRow) {
      const tags = [ex.equipment || "Peso corporal", ex.category || "Fuerza"];
      equipmentRow.innerHTML = tags.map(t => `<span class="detail-tag">${t}</span>`).join("");
    }

    // Pasos de ejecución en español
    if (instructionsSection && instructionsList) {
      if (Array.isArray(ex.instructions) && ex.instructions.length > 0) {
        instructionsList.innerHTML = ex.instructions.map(step => `<li>${step}</li>`).join("");
        instructionsSection.style.display = "block";
      } else {
        instructionsList.innerHTML = "";
        instructionsSection.style.display = "none";
      }
    }

    // Consejos técnicos en español
    if (tipsSection && tipsList) {
      if (Array.isArray(ex.tips) && ex.tips.length > 0) {
        tipsList.innerHTML = ex.tips.map(tip => `<li>${tip}</li>`).join("");
        tipsSection.style.display = "block";
      } else {
        tipsList.innerHTML = "";
        tipsSection.style.display = "none";
      }
    }

    // Descripción en español
    if (descriptionText) {
      descriptionText.textContent = ex.description || "Consulta la postura anatómica, variantes y biomecánica completa directamente en SmartWorkout.";
    }

    // Enlace de Guía Técnica Oficial
    if (guideLink) {
      guideLink.href = ex.detailUrl || `https://smartworkout.app/es/biblioteca-ejercicios`;
      guideLink.style.display = 'inline-flex';
    }

    if (detailModal) detailModal.classList.add("active");
  }

  // ----------------------------------------------------
  // 5. MÓDULO HISTORIA (CALENDARIO DE CONSISTENCIA)
  // ----------------------------------------------------
  setupHistoryModal() {
    const modal = document.getElementById("historyModal");
    const btnClose = document.getElementById("btnCloseHistory");
    if (btnClose) btnClose.addEventListener("click", () => modal.classList.remove("active"));
  }

  openHistoryModal() {
    const modal = document.getElementById("historyModal");
    const mount = document.getElementById("historyModalMount");
    if (modal && mount) {
      this.historyView = new HistoryView({ container: mount });
      this.historyView.render();
      modal.classList.add("active");
    }
  }

  // ----------------------------------------------------
  // 6. PERFIL Y MEDIDAS
  // ----------------------------------------------------
  setupProfileModal() {
    const modal = document.getElementById("profileModal");
    const btnClose = document.getElementById("btnCloseProfile");
    if (btnClose) btnClose.addEventListener("click", () => modal.classList.remove("active"));
  }

  openProfileModal() {
    const modal = document.getElementById("profileModal");
    const mount = document.getElementById("profileModalMount");
    if (modal && mount) {
      this.profileView = new ProfileView({ container: mount });
      this.profileView.render();
      modal.classList.add("active");
    }
  }

  // ----------------------------------------------------
  // 7. DISEÑAR NUEVA RUTINA (ESTILO LIMPIO EDITORIAL)
  // ----------------------------------------------------
  setupNewRoutineModal() {
    const modal = document.getElementById("newRoutineModal");
    const btnClose = document.getElementById("btnCloseNewRoutine");
    if (btnClose) btnClose.addEventListener("click", () => modal.classList.remove("active"));
  }

  openNewRoutineModal() {
    const modal = document.getElementById("newRoutineModal");
    const mount = document.getElementById("newRoutineModalMount");
    if (modal && mount) {
      this.routineManager = new RoutineManager({
        container: mount,
        onClose: () => {
          modal.classList.remove("active");
        },
        onStartRoutine: (routine) => {
          modal.classList.remove("active");
          this.openRoutineDetail(routine);
        }
      });
      this.routineManager.renderRoutineEditor();
      modal.classList.add("active");
    }
  }
}

// Inicializar la aplicación
document.addEventListener("DOMContentLoaded", () => {
  new PreloaderManager(1000);
  const app = new AppEditorialController();
  app.init();
  window.gymEditorialApp = app;
});
