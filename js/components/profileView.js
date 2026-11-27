// Módulo Mi Perfil: Medidas Corporales, Calendario y Feed de Publicaciones
import { getWorkoutPosts, getLatestMeasurements, saveMeasurementRecord, getMeasurementHistory } from '../services/storage.js';
import { BodyMeasurementWidget } from './bodyMap.js';
import { CalendarView } from './calendarView.js';
import { renderBodySvg } from '../data/muscleMap.js';
import { soundManager } from '../services/sound.js';

export class ProfileView {
  constructor(options = {}) {
    this.container = options.container || document.getElementById("profileView");
    this.activeTab = "posts"; // 'posts', 'measurements', 'calendar'
    this.currentMeasurements = getLatestMeasurements();
  }

  setTab(tabName) {
    this.activeTab = tabName;
    this.render();
  }

  render() {
    if (!this.container) return;

    const posts = getWorkoutPosts();
    const history = getMeasurementHistory();
    const totalWorkouts = posts.length;
    const totalVolume = posts.reduce((acc, p) => acc + (p.totalVolumeKg || 0), 0);

    this.container.innerHTML = `
      <!-- Perfil Header Superior -->
      <div class="profile-hero-card">
        <div class="profile-user-summary">
          <div class="profile-avatar-circle">
            <span>GR</span>
          </div>
          <div class="profile-user-info">
            <h1 class="profile-user-name">Atleta GYM-RUTINE</h1>
            <span class="profile-user-bio">Compromiso • Sobrecarga Progresiva • Disciplina</span>
          </div>
        </div>

        <div class="profile-quick-stats">
          <div class="profile-stat-box">
            <span class="stat-number">${totalWorkouts}</span>
            <span class="stat-label">Rutinas Completadas</span>
          </div>
          <div class="profile-stat-box">
            <span class="stat-number">${totalVolume.toLocaleString()} kg</span>
            <span class="stat-label">Volumen Acumulado</span>
          </div>
          <div class="profile-stat-box">
            <span class="stat-number">${history.length}</span>
            <span class="stat-label">Registros de Medidas</span>
          </div>
        </div>
      </div>

      <!-- Barra de Navegación de Pestañas del Perfil -->
      <div class="profile-tabs-bar">
        <button class="profile-tab-btn ${this.activeTab === 'posts' ? 'active' : ''}" data-tab="posts">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
            <line x1="8" y1="21" x2="16" y2="21"></line>
            <line x1="12" y1="17" x2="12" y2="21"></line>
          </svg>
          PUBLICACIONES DE RUTINAS (${posts.length})
        </button>

        <button class="profile-tab-btn ${this.activeTab === 'measurements' ? 'active' : ''}" data-tab="measurements">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="7" r="4"></circle>
            <path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2"></path>
          </svg>
          MEDIDAS DEL CUERPO (CM)
        </button>

        <button class="profile-tab-btn ${this.activeTab === 'calendar' ? 'active' : ''}" data-tab="calendar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          CALENDARIO & PROGRESO
        </button>
      </div>

      <!-- Contenido según la pestaña activa -->
      <div class="profile-tab-content" id="profileTabContent">
        ${this.activeTab === 'posts' ? this.renderPostsTab(posts) : ''}
        ${this.activeTab === 'measurements' ? this.renderMeasurementsTab() : ''}
        ${this.activeTab === 'calendar' ? '<div id="profileCalendarMount"></div>' : ''}
      </div>
    `;

    this.setupTabEvents();

    if (this.activeTab === 'measurements') {
      this.mountBodyWidget();
    } else if (this.activeTab === 'calendar') {
      const mount = document.getElementById("profileCalendarMount");
      if (mount) {
        const cal = new CalendarView({
          container: mount,
          onSelectPost: (post) => {
            this.setTab('posts');
          }
        });
        cal.render();
      }
    }
  }

  setupTabEvents() {
    this.container.querySelectorAll(".profile-tab-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        soundManager.play("tap");
        const tab = e.currentTarget.dataset.tab;
        this.setTab(tab);
      });
    });
  }

  // Pestaña 1: Feed de Publicaciones de Rutinas terminadas
  renderPostsTab(posts) {
    if (!posts || posts.length === 0) {
      return `
        <div class="empty-state-box">
          <span class="empty-icon-monochrome">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="1.5">
              <circle cx="12" cy="12" r="9"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </span>
          <h3>Aún no has completado ninguna rutina</h3>
          <p>Cuando finalices una sesión de entrenamiento, se publicará automáticamente en tu perfil con el cuerpo interactivo señalando las zonas musculares trabajadas, volumen y detalles.</p>
        </div>
      `;
    }

    return `
      <div class="posts-feed-list">
        ${posts.map(post => {
          const dateObj = new Date(post.date);
          const dateFormatted = dateObj.toLocaleDateString("es-ES", {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          });
          const timeFormatted = dateObj.toLocaleTimeString("es-ES", {
            hour: '2-digit',
            minute: '2-digit'
          });

          return `
            <div class="workout-post-card" id="post_${post.id}">
              <!-- Header del Post -->
              <div class="post-header">
                <div class="post-header-left">
                  <div class="post-avatar">GR</div>
                  <div>
                    <h3 class="post-routine-title">${post.routineTitle}</h3>
                    <div class="post-timestamp">
                      <span>${dateFormatted}</span>
                      <span>•</span>
                      <span>${timeFormatted}</span>
                      ${post.gymName ? `<span>•</span><span>${post.gymName}</span>` : ''}
                    </div>
                  </div>
                </div>

                <div class="post-badge-finished">✓ RUTINA COMPLETADA</div>
              </div>

              <!-- Métricas Principales del Entrenamiento -->
              <div class="post-metrics-grid">
                <div class="post-metric-item">
                  <span class="post-metric-lbl">TIEMPO TOTAL</span>
                  <span class="post-metric-val tabular-nums">${post.formattedDuration || '45m'}</span>
                </div>
                <div class="post-metric-item">
                  <span class="post-metric-lbl">VOLUMEN TOTAL</span>
                  <span class="post-metric-val tabular-nums">${(post.totalVolumeKg || 0).toLocaleString()} kg</span>
                  <span class="post-metric-sub">(${(post.totalVolumeLb || 0).toLocaleString()} lb)</span>
                </div>
                <div class="post-metric-item">
                  <span class="post-metric-lbl">SERIES COMPLETADAS</span>
                  <span class="post-metric-val tabular-nums">${post.completedSetsCount || 0} / ${post.totalSetsCount || 0}</span>
                </div>
              </div>

              <!-- Ilustración del Cuerpo: Zonas Musculares Trabajadas -->
              <div class="post-anatomy-section">
                <div class="anatomy-section-header">
                  <h4>ZONAS MUSCULARES TRABAJADAS (HEATMAP)</h4>
                  <div class="post-view-toggles" data-post-id="${post.id}">
                    <button type="button" class="btn-sub-toggle active" data-view="front">FRENTE</button>
                    <button type="button" class="btn-sub-toggle" data-view="back">ESPALDA</button>
                  </div>
                </div>

                <div class="post-heatmap-display" id="heatmapDisplay_${post.id}">
                  <div class="heatmap-svg-holder">
                    ${renderBodySvg({ view: "front", highlightMuscles: post.heatmap || {} })}
                  </div>
                  <div class="heatmap-info-side">
                    <h5>Grupos y Músculos Estimulados:</h5>
                    <div class="muscles-tags-list">
                      ${Object.keys(post.heatmap || {}).map(m => `
                        <span class="muscle-tag-active">${m.toUpperCase()}</span>
                      `).join('') || '<span>General</span>'}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Desglose de Ejercicios y Detalles de Series -->
              <div class="post-exercises-breakdown">
                <h4 class="breakdown-title">DESGLOSE DE EJERCICIOS Y CARGAS</h4>
                <div class="post-exercises-table">
                  ${(post.exercisesSummary || []).map((ex, idx) => `
                    <div class="breakdown-exercise-row">
                      <div class="breakdown-ex-header">
                        <span class="breakdown-ex-index">#${idx + 1}</span>
                        <strong class="breakdown-ex-name">${ex.name}</strong>
                        <span class="breakdown-ex-sets-pill">${ex.setsCompleted} series completadas</span>
                      </div>
                      ${ex.bestWeight ? `
                        <div class="breakdown-best-weight">
                          <span>Máxima Carga:</span> <strong>${ex.bestWeight}</strong>
                        </div>
                      ` : ''}
                      ${ex.notes ? `
                        <div class="breakdown-ex-note">
                          <span>Nota:</span> "${ex.notes}"
                        </div>
                      ` : ''}
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // Pestaña 2: Medidas del Cuerpo (CM) con Silueta y Líneas
  renderMeasurementsTab() {
    const history = getMeasurementHistory();

    return `
      <div class="measurements-layout">
        <!-- Widget Interactivo de Silueta con Líneas Guía -->
        <div id="bodyMeasurementWidgetMount"></div>

        <!-- Panel Lateral de Guardado e Historial -->
        <div class="measurements-history-panel">
          <div class="history-panel-card">
            <h3 class="panel-card-title">GUARDAR NUEVO REGISTRO</h3>
            <p class="panel-card-desc">Tus medidas editadas en la silueta se guardarán en tu bitácora de progreso.</p>

            <div class="form-group">
              <label class="form-label">Notas o Comentarios del Registro:</label>
              <input type="text" class="form-input" id="measurementNotesInput" placeholder="Ej. Medición en ayunas, semana 4 de volumen..." />
            </div>

            <button class="btn-primary" id="btnSaveMeasurements">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                <polyline points="17 21 17 13 7 13 7 21"></polyline>
              </svg>
              GUARDAR MEDIDAS
            </button>
          </div>

          <div class="history-records-card">
            <h3 class="panel-card-title">HISTORIAL DE MEDIDAS</h3>
            <div class="history-list">
              ${history.map(rec => {
                const d = new Date(rec.date);
                const dStr = d.toLocaleDateString("es-ES", { day: 'numeric', month: 'short', year: 'numeric' });
                const m = rec.measurements || {};

                return `
                  <div class="history-item">
                    <div class="history-item-header">
                      <span class="history-date">${dStr}</span>
                      ${rec.notes ? `<span class="history-note">"${rec.notes}"</span>` : ''}
                    </div>
                    <div class="history-chips-grid">
                      <span>Pecho: ${m.chest || '-'} cm</span>
                      <span>Brazo: ${m.arm_left || '-'} cm</span>
                      <span>Cintura: ${m.waist || '-'} cm</span>
                      <span>Pierna: ${m.thigh_left || '-'} cm</span>
                      <span>Pantorrilla: ${m.calf_left || '-'} cm</span>
                      <span>Antebrazo: ${m.forearm_left || '-'} cm</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  mountBodyWidget() {
    const mount = document.getElementById("bodyMeasurementWidgetMount");
    if (!mount) return;

    this.bodyWidget = new BodyMeasurementWidget({
      container: mount,
      measurements: this.currentMeasurements,
      onChange: (updated) => {
        this.currentMeasurements = { ...updated };
      }
    });
    this.bodyWidget.render();

    const btnSave = document.getElementById("btnSaveMeasurements");
    if (btnSave) {
      btnSave.addEventListener("click", () => {
        const notes = document.getElementById("measurementNotesInput")?.value?.trim() || "";
        saveMeasurementRecord(this.currentMeasurements, notes);
        soundManager.play("set-complete");
        alert("¡Registro de medidas corporales guardado correctamente!");
        this.render();
      });
    }

    // Toggle de frente/espalda en los heatmaps de los posts
    this.container.querySelectorAll(".post-view-toggles").forEach(toggleGroup => {
      const postId = toggleGroup.dataset.postId;
      const posts = getWorkoutPosts();
      const currentPost = posts.find(p => p.id === postId);

      toggleGroup.querySelectorAll(".btn-sub-toggle").forEach(btn => {
        btn.addEventListener("click", (e) => {
          soundManager.play("tap");
          const view = e.currentTarget.dataset.view;
          toggleGroup.querySelectorAll(".btn-sub-toggle").forEach(b => b.classList.remove("active"));
          e.currentTarget.classList.add("active");

          const holder = document.querySelector(`#heatmapDisplay_${postId} .heatmap-svg-holder`);
          if (holder && currentPost) {
            holder.innerHTML = renderBodySvg({ view: view, highlightMuscles: currentPost.heatmap || {} });
          }
        });
      });
    });
  }
}
