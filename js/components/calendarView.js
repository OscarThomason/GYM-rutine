// Componente de Calendario de Entrenamientos y Progreso para GYM-RUTINE
import { getTrainedDates } from '../services/storage.js';
import { soundManager } from '../services/sound.js';

export class CalendarView {
  constructor(options = {}) {
    this.container = options.container;
    this.currentDate = new Date();
    this.onSelectPost = options.onSelectPost || null;
  }

  render() {
    if (!this.container) return;

    const trainedDates = getTrainedDates();
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    const monthNames = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    // Primer día del mes y total de días
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 es Domingo
    // Ajustar para que Lunes sea 0
    const startOffset = (firstDayIndex + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Días del mes anterior para rellenar
    const prevMonthDays = new Date(year, month, 0).getDate();

    // Estadísticas del mes actual
    let trainedDaysInMonth = 0;
    let monthVolumeKg = 0;
    let monthMinutes = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (trainedDates[dateKey]) {
        trainedDaysInMonth++;
        trainedDates[dateKey].forEach(post => {
          monthVolumeKg += post.totalVolumeKg || 0;
          monthMinutes += Math.round((post.durationSeconds || 0) / 60);
        });
      }
    }

    this.container.innerHTML = `
      <div class="calendar-card">
        <!-- Header con selector de mes y métricas -->
        <div class="calendar-header">
          <div class="calendar-nav-group">
            <h2 class="calendar-month-title">${monthNames[month]} ${year}</h2>
            <div class="calendar-nav-buttons">
              <button type="button" class="btn-cal-nav" id="btnPrevMonth" title="Mes anterior">◀</button>
              <button type="button" class="btn-cal-nav" id="btnToday">HOY</button>
              <button type="button" class="btn-cal-nav" id="btnNextMonth" title="Mes siguiente">▶</button>
            </div>
          </div>

          <div class="calendar-month-stats">
            <div class="cal-stat-pill">
              <span class="stat-number">${trainedDaysInMonth}</span>
              <span class="stat-desc">Días Entrenados</span>
            </div>
            <div class="cal-stat-pill">
              <span class="stat-number">${monthVolumeKg.toLocaleString()}</span>
              <span class="stat-desc">kg Levantados</span>
            </div>
            <div class="cal-stat-pill">
              <span class="stat-number">${monthMinutes}m</span>
              <span class="stat-desc">Tiempo Total</span>
            </div>
          </div>
        </div>

        <!-- Cuadrícula del Calendario -->
        <div class="calendar-grid-wrapper">
          <div class="calendar-weekdays-row">
            <span>LUN</span>
            <span>MAR</span>
            <span>MIÉ</span>
            <span>JUE</span>
            <span>VIE</span>
            <span>SÁB</span>
            <span>DOM</span>
          </div>

          <div class="calendar-days-grid">
            <!-- Días del mes anterior -->
            ${Array.from({ length: startOffset }, (_, i) => {
              const prevDayNum = prevMonthDays - startOffset + i + 1;
              return `<div class="calendar-day-cell cell-other-month"><span class="day-number">${prevDayNum}</span></div>`;
            }).join('')}

            <!-- Días del mes actual -->
            ${Array.from({ length: daysInMonth }, (_, i) => {
              const dayNum = i + 1;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const hasWorkouts = trainedDates[dateKey];
              const isToday = this.isToday(year, month, dayNum);

              return `
                <div class="calendar-day-cell cell-current-month ${hasWorkouts ? 'has-workout' : ''} ${isToday ? 'cell-today' : ''}" 
                     data-date="${dateKey}">
                  <span class="day-number">${dayNum}</span>
                  ${hasWorkouts ? `
                    <div class="workout-indicator-badge">
                      <span class="indicator-flame">●</span>
                      <span class="workout-count">${hasWorkouts.length}</span>
                    </div>
                    <div class="workout-names-tooltip">
                      ${hasWorkouts.map(w => `<div>${w.routineTitle}</div>`).join('')}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    // Eventos
    const btnPrev = this.container.querySelector("#btnPrevMonth");
    const btnNext = this.container.querySelector("#btnNextMonth");
    const btnToday = this.container.querySelector("#btnToday");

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

    // Clic en días entrenados
    this.container.querySelectorAll(".has-workout").forEach(cell => {
      cell.addEventListener("click", (e) => {
        const dateKey = e.currentTarget.dataset.date;
        const workouts = trainedDates[dateKey];
        if (workouts && workouts.length > 0) {
          soundManager.play("open");
          if (this.onSelectPost) {
            this.onSelectPost(workouts[0]);
          }
        }
      });
    });
  }

  isToday(year, month, day) {
    const today = new Date();
    return today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
  }
}
