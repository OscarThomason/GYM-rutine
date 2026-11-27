// Componente de Historia y Calendario de Entrenamientos • GYM-RUTINE
import { getWorkoutPosts, getTrainedDates } from '../services/storage.js';
import { soundManager } from '../services/sound.js';

export class HistoryView {
  constructor(options = {}) {
    this.container = options.container;
    this.currentDate = new Date();
    this.selectedDateKey = null;
    this.selectedPost = null;

    // Seleccionar por defecto la fecha del post más reciente si existe
    const allPosts = getWorkoutPosts();
    if (allPosts.length > 0) {
      this.selectedPost = allPosts[0];
      this.selectedDateKey = allPosts[0].date.split('T')[0];
    }
  }

  render() {
    if (!this.container) return;

    const trainedDates = getTrainedDates();
    const allPosts = getWorkoutPosts();
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    const monthNames = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    // Primer día del mes y cálculo de offset (Lunes = 0)
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 es Domingo
    const startOffset = (firstDayIndex + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    // Días del mes actual
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    let daysHtml = "";

    // Relleno mes anterior
    for (let i = 0; i < startOffset; i++) {
      const prevNum = prevMonthDays - startOffset + i + 1;
      daysHtml += `
        <div class="hist-day-cell other-month">
          <span class="hist-day-num">${prevNum}</span>
        </div>
      `;
    }

    // Días del mes
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const hasWorkouts = trainedDates[dateKey];
      const isToday = dateKey === todayStr;
      const isSelected = dateKey === this.selectedDateKey;

      daysHtml += `
        <div class="hist-day-cell ${hasWorkouts ? 'has-routine' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" 
             data-date="${dateKey}" style="${isSelected ? 'border-color: #ffffff; background: rgba(255, 255, 255, 0.08);' : ''}">
          <span class="hist-day-num">${day}</span>
          ${hasWorkouts ? `<div class="hist-routine-dot" title="${hasWorkouts.length} sesión(es)"></div>` : ''}
        </div>
      `;
    }

    // Estadísticas globales del mes
    let monthSessions = 0;
    let monthVolumeKg = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const dKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (trainedDates[dKey]) {
        monthSessions += trainedDates[dKey].length;
        trainedDates[dKey].forEach(p => {
          monthVolumeKg += (p.totalVolumeKg || 0);
        });
      }
    }

    this.container.innerHTML = `
      <div class="history-module-wrapper">
        <!-- Columna Izquierda: Calendario Mensual -->
        <div class="history-calendar-panel">
          <div class="history-calendar-header">
            <h3 class="history-calendar-title">${monthNames[month].toUpperCase()} ${year}</h3>
            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn-editor-back" id="btnHistPrevMonth" style="padding: 4px 10px;">◀</button>
              <button type="button" class="btn-editor-back" id="btnHistToday" style="padding: 4px 10px;">HOY</button>
              <button type="button" class="btn-editor-back" id="btnHistNextMonth" style="padding: 4px 10px;">▶</button>
            </div>
          </div>

          <!-- Barra de resumen mensual -->
          <div style="display: flex; gap: 1rem; margin-bottom: 0.5rem;">
            <span style="font-family: var(--font-mono); font-size: 11px; color: var(--color-gray-400);">
              Sesiones este mes: <strong style="color: var(--color-white);">${monthSessions}</strong>
            </span>
            <span style="font-family: var(--font-mono); font-size: 11px; color: var(--color-gray-400);">
              Volumen: <strong style="color: var(--color-white);">${monthVolumeKg.toLocaleString()} kg</strong>
            </span>
          </div>

          <div class="history-calendar-grid">
            <div class="hist-weekday-cell">LUN</div>
            <div class="hist-weekday-cell">MAR</div>
            <div class="hist-weekday-cell">MIÉ</div>
            <div class="hist-weekday-cell">JUE</div>
            <div class="hist-weekday-cell">VIE</div>
            <div class="hist-weekday-cell">SÁB</div>
            <div class="hist-weekday-cell">DOM</div>
            ${daysHtml}
          </div>
        </div>

        <!-- Columna Derecha: Detalle de Sesión Seleccionada -->
        <div class="history-detail-panel" id="histDetailPanel">
          ${this.renderSessionDetail(this.selectedPost, this.selectedDateKey, trainedDates)}
        </div>
      </div>
    `;

    this.bindEvents(trainedDates);
  }

  renderSessionDetail(post, dateKey, trainedDates) {
    if (!post) {
      if (dateKey && trainedDates[dateKey] && trainedDates[dateKey].length > 0) {
        post = trainedDates[dateKey][0];
        this.selectedPost = post;
      }
    }

    if (!post) {
      return `
        <div class="hist-detail-empty">
          <p style="font-family: var(--font-mono); font-size: 11px; color: var(--color-white); margin-bottom: 8px;">[ SIN SESIÓN SELECCIONADA ]</p>
          <p>Toca cualquier día marcado en el calendario para inspeccionar el resumen de tu entrenamiento.</p>
        </div>
      `;
    }

    const postDate = new Date(post.date);
    const dateFormatted = postDate.toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    const exercisesHtml = (post.exercisesSummary || []).map(ex => `
      <div class="hist-ex-item">
        <span style="font-weight: 600; color: #fff;">${ex.name}</span>
        <span style="font-family: var(--font-mono); color: var(--color-gray-400);">${ex.bestWeight || `${ex.setsCompleted} series`}</span>
      </div>
    `).join('');

    return `
      <div class="hist-session-card">
        <div class="hist-session-header">
          <h3 class="hist-session-title">${post.routineTitle}</h3>
          <span class="hist-session-date">${dateFormatted.toUpperCase()} • ${post.gymName || "Gimnasio"}</span>
        </div>

        <div class="hist-metrics-row">
          <div class="hist-metric-box">
            <span class="hist-metric-val">${post.formattedDuration || "00:00"}</span>
            <span class="hist-metric-lbl">DURACIÓN</span>
          </div>
          <div class="hist-metric-box">
            <span class="hist-metric-val">${(post.totalVolumeKg || 0).toLocaleString()} kg</span>
            <span class="hist-metric-lbl">VOLUMEN</span>
          </div>
          <div class="hist-metric-box">
            <span class="hist-metric-val">${post.completedSetsCount || 0} / ${post.totalSetsCount || 0}</span>
            <span class="hist-metric-lbl">SERIES HECHAS</span>
          </div>
        </div>

        <div>
          <h4 style="font-family: var(--font-mono); font-size: 10px; color: var(--color-gray-400); letter-spacing: 0.1em; margin-bottom: 8px;">
            EJERCICIOS COMPLETADOS (${(post.exercisesSummary || []).length})
          </h4>
          <div class="hist-exercises-list">
            ${exercisesHtml || '<p style="color: #666; font-size: 11px;">Sin ejercicios registrados.</p>'}
          </div>
        </div>
      </div>
    `;
  }

  bindEvents(trainedDates) {
    const btnPrev = this.container.querySelector("#btnHistPrevMonth");
    const btnNext = this.container.querySelector("#btnHistNextMonth");
    const btnToday = this.container.querySelector("#btnHistToday");

    if (btnPrev) {
      btnPrev.addEventListener("click", () => {
        soundManager.play("click");
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.render();
      });
    }

    if (btnNext) {
      btnNext.addEventListener("click", () => {
        soundManager.play("click");
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.render();
      });
    }

    if (btnToday) {
      btnToday.addEventListener("click", () => {
        soundManager.play("click");
        this.currentDate = new Date();
        this.render();
      });
    }

    // Selección de días en el calendario
    this.container.querySelectorAll(".hist-day-cell:not(.other-month)").forEach(cell => {
      cell.addEventListener("click", (e) => {
        const dateKey = e.currentTarget.dataset.date;
        this.selectedDateKey = dateKey;
        const workouts = trainedDates[dateKey];
        if (workouts && workouts.length > 0) {
          soundManager.play("open");
          this.selectedPost = workouts[0];
        } else {
          soundManager.play("tap");
          this.selectedPost = null;
        }

        // Re-renderizar para actualizar estados y panel
        this.render();
      });
    });
  }
}
