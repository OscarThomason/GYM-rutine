// Componente Anatómico del Cuerpo: Medidas con Líneas Guía y Mapa de Calor Muscular
import { renderBodySvg, BODY_MEASUREMENT_POINTS } from '../data/muscleMap.js';
import { soundManager } from '../services/sound.js';

export class BodyMeasurementWidget {
  constructor(options = {}) {
    this.container = options.container;
    this.measurements = options.measurements || {};
    this.onChange = options.onChange || null;
    this.currentView = "front"; // 'front' o 'back'
  }

  setMeasurements(newMeasurements) {
    this.measurements = { ...newMeasurements };
    this.render();
  }

  render() {
    if (!this.container) return;

    const isFront = this.currentView === "front";
    // Filtrar puntos para la vista actual
    const points = BODY_MEASUREMENT_POINTS.filter(p => {
      if (p.view === "back") return !isFront;
      return isFront;
    });

    this.container.innerHTML = `
      <div class="body-measurement-card">
        <div class="body-widget-header">
          <div>
            <h3 class="widget-title">SILUETA DE MEDIDAS CORPORALES</h3>
            <span class="widget-subtitle">Ajusta tus medidas en centímetros (cm) sobre las líneas conectoras.</span>
          </div>
          <div class="view-switch-btns">
            <button type="button" class="btn-view-toggle ${isFront ? 'active' : ''}" data-view="front">
              FRENTE
            </button>
            <button type="button" class="btn-view-toggle ${!isFront ? 'active' : ''}" data-view="back">
              ESPALDA
            </button>
          </div>
        </div>

        <div class="body-canvas-stage">
          <!-- Silueta SVG Central -->
          <div class="body-svg-wrapper">
            ${renderBodySvg({ view: this.currentView })}
          </div>

          <!-- Líneas de Medición y Controles Flotantes Superpuestos -->
          <div class="measurement-lines-layer">
            ${points.map(pt => {
              const currentVal = this.measurements[pt.id] !== undefined ? this.measurements[pt.id] : pt.defaultVal;
              const isLeft = pt.align === "left";
              // Posición porcentual sobre el canvas SVG (300 x 480)
              const topPercent = (pt.y / 480) * 100;
              const leftPercent = (pt.x / 300) * 100;

              return `
                <div class="measurement-anchor anchor-${pt.align}" 
                     style="top: ${topPercent}%; left: ${leftPercent}%;">
                  <!-- Punto ancla sobre el cuerpo -->
                  <div class="anchor-dot"></div>

                  <!-- Línea conectora -->
                  <div class="anchor-line"></div>

                  <!-- Caja de entrada de medida -->
                  <div class="anchor-callout">
                    <span class="callout-label">${pt.name}</span>
                    <div class="callout-input-box">
                      <input type="number" step="0.5" class="measurement-input" 
                             data-point-id="${pt.id}" 
                             value="${currentVal}" />
                      <span class="callout-unit">cm</span>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    // Eventos de cambio de vista
    this.container.querySelectorAll(".btn-view-toggle").forEach(btn => {
      btn.addEventListener("click", (e) => {
        soundManager.play("tap");
        this.currentView = e.currentTarget.dataset.view;
        this.render();
      });
    });

    // Eventos de inputs de medida
    this.container.querySelectorAll(".measurement-input").forEach(inp => {
      inp.addEventListener("change", (e) => {
        const pointId = e.target.dataset.pointId;
        const val = parseFloat(e.target.value) || 0;
        this.measurements[pointId] = val;
        soundManager.play("click");
        if (this.onChange) {
          this.onChange(this.measurements);
        }
      });
    });
  }
}

// Renderizador estático o dinámico de Mapa de Calor Muscular para publicaciones
export function renderWorkoutHeatmapPreview(heatmap = {}, view = "front") {
  return `
    <div class="workout-heatmap-container">
      <div class="heatmap-svg-box">
        ${renderBodySvg({ view: view, highlightMuscles: heatmap })}
      </div>
      <div class="heatmap-legend">
        <span class="legend-dot"></span>
        <span class="legend-text">Músculos activos en la rutina</span>
      </div>
    </div>
  `;
}
