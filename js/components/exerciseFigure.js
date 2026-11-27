// Componente Ilustrador Vectorial de Monigote Blanco Minimalista • GYM-RUTINE
// Dibuja una figura humana articulada en blanco puro (#FFFFFF) sobre fondo negro profundo (#080808)
// con posturas biomecánicas exactas y animación rítmica sutil de dos fases (inicial -> contracción).

export class ExerciseFigure {
  /**
   * Clasifica el ejercicio según su patrón biomecánico principal
   */
  static detectPattern(exercise) {
    if (!exercise) return 'bench_press';
    const text = `${exercise.name || ''} ${exercise.name_es || ''} ${exercise.category || ''} ${exercise.muscleGroup || ''} ${(exercise.primaryMuscles || []).join(' ')}`.toLowerCase();

    // 1. Press Horizontal / Pecho plano
    if (/bench press|press de banca|press plano|pushup|push-up|flexion|chest press|pec deck|aperturas|flyes/.test(text)) {
      if (/incline|inclinado/.test(text)) return 'incline_press';
      return 'bench_press';
    }

    // 2. Press Inclinado
    if (/incline|inclinad/.test(text)) {
      return 'incline_press';
    }

    // 3. Press Vertical / Hombros
    if (/military|militar|overhead|shoulder press|press de hombro|arnold/.test(text)) {
      return 'overhead_press';
    }

    // 4. Elevaciones Laterales / Deltoides
    if (/lateral raise|elevacion lateral|elevaciones laterales|reverse fly|pajaro|face pull|shrug|encogimiento/.test(text)) {
      return 'lateral_raise';
    }

    // 5. Sentadillas / Piernas empuje
    if (/squat|sentadilla|lunge|zancada|bulgarian|split squat|hack/.test(text)) {
      return 'squat';
    }

    // 6. Peso Muerto / Cadena posterior
    if (/deadlift|peso muerto|good morning|hip thrust|puente de gluteo/.test(text)) {
      return 'deadlift';
    }

    // 7. Prensa de Piernas
    if (/leg press|prensa/.test(text)) {
      return 'leg_press';
    }

    // 8. Extensiones / Curls de Piernas
    if (/leg curl|curl femoral|leg extension|extension de pierna|calf raise|gemelo|pantorrilla/.test(text)) {
      return 'leg_curl_extension';
    }

    // 9. Tracción Vertical (Dominadas / Jalones)
    if (/pullup|pull-up|chin-up|dominada|lat pulldown|jalon|pulldown/.test(text)) {
      return 'pullup_latpulldown';
    }

    // 10. Remos / Tracción Horizontal
    if (/row|remo|t-bar|pendlay/.test(text)) {
      return 'row';
    }

    // 11. Bíceps
    if (/bicep|biceps|bíceps|curl de b|preacher|scott|martillo|hammer/.test(text)) {
      return 'bicep_curl';
    }

    // 12. Tríceps
    if (/tricep|triceps|tríceps|skullcrusher|pushdown|dip|fondo|press frances/.test(text)) {
      return 'tricep_extension';
    }

    // 13. Core / Abdominales
    if (/crunch|sit-up|plank|plancha|abdominal|core|twist|rusa|hollow/.test(text)) {
      return 'core_abs';
    }

    // Fallbacks por grupo muscular
    const muscle = (exercise.muscleGroup || (exercise.primaryMuscles && exercise.primaryMuscles[0]) || '').toLowerCase();
    if (muscle === 'chest') return 'bench_press';
    if (muscle === 'back') return 'row';
    if (muscle === 'legs') return 'squat';
    if (muscle === 'shoulders') return 'overhead_press';
    if (muscle === 'arms') return 'bicep_curl';
    if (muscle === 'core') return 'core_abs';

    return 'bench_press';
  }

  /**
   * Genera el SVG en string para el ejercicio
   */
  static getSvg(exercise, options = {}) {
    const pattern = this.detectPattern(exercise);
    const width = options.width || 240;
    const height = options.height || 180;
    const uid = 'fig_' + Math.random().toString(36).substr(2, 7);

    // Animación biomecánica CSS sutil de 2 fases (3.2s)
    const animationStyle = `
      <style>
        @keyframes pulseMotion_${uid} {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: var(--anim-transform, translateY(-5px)); }
        }
        .anim-group_${uid} {
          animation: pulseMotion_${uid} 3.2s ease-in-out infinite;
          transform-origin: center center;
        }
        .figure-line {
          stroke: #FFFFFF;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        .vector-path {
          stroke: rgba(255, 255, 255, 0.4);
          stroke-dasharray: 3 3;
          fill: none;
        }
      </style>
    `;

    let content = '';

    switch (pattern) {
      // ----------------------------------------------------
      // 1. PRESS DE BANCA PLANO
      // ----------------------------------------------------
      case 'bench_press':
        content = `
          <!-- Banco horizontal -->
          <line x1="45" y1="120" x2="155" y2="120" stroke="rgba(255,255,255,0.25)" stroke-width="4" stroke-linecap="round" />
          <line x1="60" y1="120" x2="60" y2="148" stroke="rgba(255,255,255,0.2)" stroke-width="3" />
          <line x1="140" y1="120" x2="140" y2="148" stroke="rgba(255,255,255,0.2)" stroke-width="3" />
          
          <!-- Monigote acostado -->
          <!-- Cabeza -->
          <circle cx="62" cy="112" r="7" fill="#FFFFFF" />
          <!-- Torso -->
          <line x1="69" y1="115" x2="115" y2="115" class="figure-line" stroke-width="3.5" />
          <!-- Piernas dobladas al suelo -->
          <polyline points="115,115 132,118 138,148" class="figure-line" stroke-width="3" fill="none" />

          <!-- Brazos y Barra Animados (Empuje vertical) -->
          <g class="anim-group_${uid}" style="--anim-transform: translateY(-16px);">
            <!-- Brazos -->
            <polyline points="85,115 95,90 92,68" class="figure-line" stroke-width="3" fill="none" />
            <!-- Barra con Discos -->
            <line x1="72" y1="68" x2="112" y2="68" class="figure-line" stroke-width="3" />
            <rect x="68" y="58" width="4" height="20" rx="1" fill="#FFFFFF" />
            <rect x="112" y="58" width="4" height="20" rx="1" fill="#FFFFFF" />
          </g>

          <!-- Flecha vectorial de trayectoria -->
          <path d="M 92,94 L 92,72" class="vector-path" stroke-width="1.5" />
          <polyline points="89,76 92,71 95,76" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" fill="none" />
        `;
        break;

      // ----------------------------------------------------
      // 2. PRESS INCLINADO
      // ----------------------------------------------------
      case 'incline_press':
        content = `
          <!-- Banco a 45 grados -->
          <line x1="50" y1="135" x2="105" y2="80" stroke="rgba(255,255,255,0.25)" stroke-width="4" stroke-linecap="round" />
          <line x1="50" y1="135" x2="50" y2="150" stroke="rgba(255,255,255,0.2)" stroke-width="3" />
          <line x1="85" y1="135" x2="85" y2="150" stroke="rgba(255,255,255,0.2)" stroke-width="3" />

          <!-- Monigote inclinado -->
          <circle cx="98" cy="74" r="7" fill="#FFFFFF" />
          <line x1="93" y1="80" x2="60" y2="120" class="figure-line" stroke-width="3.5" />
          <polyline points="60,120 75,135 78,152" class="figure-line" stroke-width="3" fill="none" />

          <!-- Brazos y Barra empujando a 45 grados -->
          <g class="anim-group_${uid}" style="--anim-transform: translate(10px, -12px);">
            <polyline points="80,95 96,75 110,60" class="figure-line" stroke-width="3" fill="none" />
            <line x1="95" y1="50" x2="125" y2="70" class="figure-line" stroke-width="3" />
            <rect x="91" y="42" width="4" height="18" rx="1" transform="rotate(-35 91 42)" fill="#FFFFFF" />
            <rect x="122" y="62" width="4" height="18" rx="1" transform="rotate(-35 122 62)" fill="#FFFFFF" />
          </g>

          <path d="M 88,88 L 108,68" class="vector-path" stroke-width="1.5" />
          <polyline points="102,68 108,68 108,74" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" fill="none" />
        `;
        break;

      // ----------------------------------------------------
      // 3. PRESS MILITAR / SOBRE LA CABEZA
      // ----------------------------------------------------
      case 'overhead_press':
        content = `
          <!-- Suelo -->
          <line x1="60" y1="152" x2="140" y2="152" stroke="rgba(255,255,255,0.15)" stroke-width="2" />

          <!-- Monigote de pie -->
          <circle cx="100" cy="55" r="7" fill="#FFFFFF" />
          <!-- Torso recto -->
          <line x1="100" y1="62" x2="100" y2="105" class="figure-line" stroke-width="3.5" />
          <!-- Piernas firmes -->
          <line x1="100" y1="105" x2="88" y2="152" class="figure-line" stroke-width="3" />
          <line x1="100" y1="105" x2="112" y2="152" class="figure-line" stroke-width="3" />

          <!-- Brazos y Barra empujando verticalmente hacia arriba -->
          <g class="anim-group_${uid}" style="--anim-transform: translateY(-20px);">
            <polyline points="100,72 84,65 84,40" class="figure-line" stroke-width="2.8" fill="none" />
            <polyline points="100,72 116,65 116,40" class="figure-line" stroke-width="2.8" fill="none" />
            <!-- Barra -->
            <line x1="70" y1="40" x2="130" y2="40" class="figure-line" stroke-width="3" />
            <rect x="66" y="30" width="4" height="20" rx="1" fill="#FFFFFF" />
            <rect x="130" y="30" width="4" height="20" rx="1" fill="#FFFFFF" />
          </g>

          <!-- Flechas vectoriales de empuje -->
          <path d="M 84,60 L 84,44" class="vector-path" stroke-width="1.2" />
          <path d="M 116,60 L 116,44" class="vector-path" stroke-width="1.2" />
        `;
        break;

      // ----------------------------------------------------
      // 4. ELEVACIONES LATERALES / PÁJAROS
      // ----------------------------------------------------
      case 'lateral_raise':
        content = `
          <line x1="70" y1="152" x2="130" y2="152" stroke="rgba(255,255,255,0.15)" stroke-width="2" />
          <circle cx="100" cy="58" r="7" fill="#FFFFFF" />
          <line x1="100" y1="65" x2="100" y2="110" class="figure-line" stroke-width="3.5" />
          <line x1="100" y1="110" x2="90" y2="152" class="figure-line" stroke-width="3" />
          <line x1="100" y1="110" x2="110" y2="152" class="figure-line" stroke-width="3" />

          <!-- Brazos con mancuernas abriéndose en arco -->
          <g class="anim-group_${uid}" style="--anim-transform: translateY(-15px) scaleY(1.05);">
            <polyline points="100,72 74,74 54,72" class="figure-line" stroke-width="3" fill="none" />
            <polyline points="100,72 126,74 146,72" class="figure-line" stroke-width="3" fill="none" />
            <!-- Mancuernas -->
            <line x1="48" y1="72" x2="60" y2="72" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" />
            <line x1="140" y1="72" x2="152" y2="72" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" />
          </g>

          <!-- Arcos de movimiento -->
          <path d="M 70,95 Q 55,85 54,72" class="vector-path" stroke-width="1.5" />
          <path d="M 130,95 Q 145,85 146,72" class="vector-path" stroke-width="1.5" />
        `;
        break;

      // ----------------------------------------------------
      // 5. SENTADILLA / SQUAT
      // ----------------------------------------------------
      case 'squat':
        content = `
          <line x1="50" y1="152" x2="150" y2="152" stroke="rgba(255,255,255,0.15)" stroke-width="2" />

          <g class="anim-group_${uid}" style="--anim-transform: translateY(18px);">
            <!-- Barra en trapecios -->
            <line x1="68" y1="62" x2="132" y2="62" class="figure-line" stroke-width="3.5" />
            <rect x="64" y="52" width="4" height="20" rx="1" fill="#FFFFFF" />
            <rect x="132" y="52" width="4" height="20" rx="1" fill="#FFFFFF" />

            <!-- Cabeza -->
            <circle cx="100" cy="52" r="7" fill="#FFFFFF" />
            <!-- Torso en flexión atlética -->
            <line x1="100" y1="60" x2="88" y2="95" class="figure-line" stroke-width="3.5" />
            <!-- Brazos sujetando la barra -->
            <polyline points="100,64 88,62 82,62" class="figure-line" stroke-width="2.5" fill="none" />
            <polyline points="100,64 112,62 118,62" class="figure-line" stroke-width="2.5" fill="none" />

            <!-- Muslos a 90 grados y piernas -->
            <polyline points="88,95 118,102 112,150" class="figure-line" stroke-width="3.2" fill="none" />
          </g>

          <!-- Flecha de profundidad -->
          <path d="M 100,75 L 100,105" class="vector-path" stroke-width="1.5" />
          <polyline points="96,100 100,105 104,100" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" fill="none" />
        `;
        break;

      // ----------------------------------------------------
      // 6. PESO MUERTO / DEADLIFT
      // ----------------------------------------------------
      case 'deadlift':
        content = `
          <line x1="50" y1="152" x2="150" y2="152" stroke="rgba(255,255,255,0.15)" stroke-width="2" />

          <g class="anim-group_${uid}" style="--anim-transform: translateY(-16px) rotate(-6deg);">
            <!-- Monigote en bisagra de cadera -->
            <circle cx="78" cy="74" r="7" fill="#FFFFFF" />
            <line x1="82" y1="78" x2="114" y2="102" class="figure-line" stroke-width="3.5" />
            <polyline points="114,102 124,124 116,152" class="figure-line" stroke-width="3.2" fill="none" />

            <!-- Brazos rectos traccionando la barra -->
            <line x1="88" y1="84" x2="98" y2="132" class="figure-line" stroke-width="3" />
            
            <!-- Barra en suelo / despegue -->
            <line x1="75" y1="132" x2="125" y2="132" class="figure-line" stroke-width="3.5" />
            <circle cx="75" cy="132" r="12" stroke="#FFFFFF" stroke-width="2.5" fill="none" />
            <circle cx="125" cy="132" r="12" stroke="#FFFFFF" stroke-width="2.5" fill="none" />
          </g>

          <path d="M 98,138 L 98,110" class="vector-path" stroke-width="1.5" />
          <polyline points="95,115 98,110 101,115" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" fill="none" />
        `;
        break;

      // ----------------------------------------------------
      // 7. PRENSA DE PIERNAS / LEG PRESS
      // ----------------------------------------------------
      case 'leg_press':
        content = `
          <!-- Máquina / Riel inclinado -->
          <line x1="60" y1="130" x2="90" y2="145" stroke="rgba(255,255,255,0.25)" stroke-width="4" />
          <line x1="80" y1="140" x2="140" y2="80" stroke="rgba(255,255,255,0.2)" stroke-width="3" stroke-dasharray="4 4" />

          <!-- Monigote sentado -->
          <circle cx="62" cy="115" r="7" fill="#FFFFFF" />
          <line x1="68" y1="120" x2="88" y2="138" class="figure-line" stroke-width="3.5" />

          <!-- Piernas y Plataforma empujando -->
          <g class="anim-group_${uid}" style="--anim-transform: translate(12px, -12px);">
            <polyline points="88,138 106,108 126,86" class="figure-line" stroke-width="3.2" fill="none" />
            <!-- Plataforma de la prensa -->
            <line x1="116" y1="76" x2="138" y2="98" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" />
          </g>
        `;
        break;

      // ----------------------------------------------------
      // 8. EXTENSIONES / CURLS DE PIERNAS
      // ----------------------------------------------------
      case 'leg_curl_extension':
        content = `
          <!-- Asiento de máquina -->
          <line x1="70" y1="115" x2="110" y2="115" stroke="rgba(255,255,255,0.3)" stroke-width="4" />
          <line x1="70" y1="115" x2="70" y2="80" stroke="rgba(255,255,255,0.3)" stroke-width="4" />
          <line x1="85" y1="115" x2="85" y2="148" stroke="rgba(255,255,255,0.2)" stroke-width="3" />

          <circle cx="70" cy="70" r="7" fill="#FFFFFF" />
          <line x1="72" y1="78" x2="80" y2="115" class="figure-line" stroke-width="3.5" />
          <line x1="80" y1="115" x2="112" y2="115" class="figure-line" stroke-width="3.2" />

          <!-- Pierna inferior extendiendo en arco -->
          <g class="anim-group_${uid}" style="--anim-transform: rotate(-35deg); transform-origin: 112px 115px;">
            <polyline points="112,115 125,145" class="figure-line" stroke-width="3.2" fill="none" />
            <circle cx="125" cy="145" r="5" fill="#FFFFFF" />
          </g>
          <path d="M 125,145 Q 138,135 142,118" class="vector-path" stroke-width="1.5" />
        `;
        break;

      // ----------------------------------------------------
      // 9. DOMINADAS / JALÓN AL PECHO
      // ----------------------------------------------------
      case 'pullup_latpulldown':
        content = `
          <!-- Barra fija superior -->
          <line x1="60" y1="36" x2="140" y2="36" stroke="rgba(255,255,255,0.3)" stroke-width="4" stroke-linecap="round" />

          <g class="anim-group_${uid}" style="--anim-transform: translateY(-16px);">
            <!-- Brazos agarrando la barra -->
            <polyline points="100,68 85,48 82,36" class="figure-line" stroke-width="3" fill="none" />
            <polyline points="100,68 115,48 118,36" class="figure-line" stroke-width="3" fill="none" />

            <!-- Cabeza -->
            <circle cx="100" cy="56" r="7" fill="#FFFFFF" />
            <!-- Torso en V -->
            <line x1="100" y1="64" x2="100" y2="106" class="figure-line" stroke-width="3.5" />
            <!-- Piernas flexionadas -->
            <polyline points="100,106 95,130 102,148" class="figure-line" stroke-width="3" fill="none" />
          </g>

          <path d="M 100,75 L 100,50" class="vector-path" stroke-width="1.5" />
          <polyline points="96,55 100,50 104,55" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" fill="none" />
        `;
        break;

      // ----------------------------------------------------
      // 10. REMO / ROW (TRACCIÓN HORIZONTAL)
      // ----------------------------------------------------
      case 'row':
        content = `
          <line x1="60" y1="152" x2="140" y2="152" stroke="rgba(255,255,255,0.15)" stroke-width="2" />

          <!-- Monigote inclinado a 45 grados -->
          <circle cx="80" cy="70" r="7" fill="#FFFFFF" />
          <line x1="84" y1="75" x2="114" y2="98" class="figure-line" stroke-width="3.5" />
          <polyline points="114,98 122,122 116,152" class="figure-line" stroke-width="3.2" fill="none" />

          <!-- Brazos y Barra traccionando hacia el torso -->
          <g class="anim-group_${uid}" style="--anim-transform: translate(8px, -14px);">
            <polyline points="92,80 88,102 96,122" class="figure-line" stroke-width="3" fill="none" />
            <line x1="82" y1="122" x2="112" y2="122" class="figure-line" stroke-width="3.5" />
            <rect x="78" y="114" width="4" height="16" rx="1" fill="#FFFFFF" />
            <rect x="112" y="114" width="4" height="16" rx="1" fill="#FFFFFF" />
          </g>

          <path d="M 94,128 L 98,105" class="vector-path" stroke-width="1.5" />
          <polyline points="94,110 98,105 102,110" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" fill="none" />
        `;
        break;

      // ----------------------------------------------------
      // 11. CURL DE BÍCEPS
      // ----------------------------------------------------
      case 'bicep_curl':
        content = `
          <line x1="70" y1="152" x2="130" y2="152" stroke="rgba(255,255,255,0.15)" stroke-width="2" />
          <circle cx="95" cy="56" r="7" fill="#FFFFFF" />
          <line x1="95" y1="63" x2="95" y2="108" class="figure-line" stroke-width="3.5" />
          <line x1="95" y1="108" x2="90" y2="152" class="figure-line" stroke-width="3" />
          <line x1="95" y1="108" x2="104" y2="152" class="figure-line" stroke-width="3" />

          <!-- Brazo flexionando en arco hacia el hombro -->
          <line x1="95" y1="72" x2="98" y2="95" class="figure-line" stroke-width="3" />
          <g class="anim-group_${uid}" style="--anim-transform: rotate(-75deg); transform-origin: 98px 95px;">
            <polyline points="98,95 116,95" class="figure-line" stroke-width="3" fill="none" />
            <!-- Mancuerna -->
            <line x1="116" y1="88" x2="116" y2="102" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" />
          </g>

          <path d="M 116,115 Q 124,95 112,80" class="vector-path" stroke-width="1.5" />
        `;
        break;

      // ----------------------------------------------------
      // 12. TRÍCEPS / FONDOS / EXTENSIÓN
      // ----------------------------------------------------
      case 'tricep_extension':
        content = `
          <!-- Paralela o Polea superior -->
          <line x1="75" y1="35" x2="125" y2="35" stroke="rgba(255,255,255,0.3)" stroke-width="3" />
          <line x1="100" y1="35" x2="100" y2="70" stroke="rgba(255,255,255,0.25)" stroke-dasharray="3 3" />

          <circle cx="100" cy="62" r="7" fill="#FFFFFF" />
          <line x1="100" y1="69" x2="98" y2="112" class="figure-line" stroke-width="3.5" />
          <line x1="98" y1="112" x2="92" y2="152" class="figure-line" stroke-width="3" />
          <line x1="98" y1="112" x2="106" y2="152" class="figure-line" stroke-width="3" />

          <!-- Brazos extendiendo hacia abajo -->
          <polyline points="100,74 108,92" class="figure-line" stroke-width="3" />
          <g class="anim-group_${uid}" style="--anim-transform: rotate(50deg); transform-origin: 108px 92px;">
            <line x1="108" y1="92" x2="104" y2="118" class="figure-line" stroke-width="3" />
            <line x1="98" y1="118" x2="110" y2="118" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" />
          </g>

          <path d="M 112,96 L 106,120" class="vector-path" stroke-width="1.5" />
        `;
        break;

      // ----------------------------------------------------
      // 13. CORE / ABDOMINALES / PLANCHA
      // ----------------------------------------------------
      case 'core_abs':
      default:
        content = `
          <!-- Suelo -->
          <line x1="45" y1="135" x2="155" y2="135" stroke="rgba(255,255,255,0.2)" stroke-width="3" />

          <!-- Monigote en elevación de torso (Crunch) -->
          <g class="anim-group_${uid}" style="--anim-transform: rotate(-15deg); transform-origin: 90px 132px;">
            <circle cx="60" cy="108" r="7" fill="#FFFFFF" />
            <line x1="66" y1="112" x2="90" y2="132" class="figure-line" stroke-width="3.5" />
            <polyline points="66,112 74,106 82,112" class="figure-line" stroke-width="2.5" fill="none" />
          </g>

          <!-- Piernas flexionadas firmes en el suelo -->
          <polyline points="90,132 115,110 135,135" class="figure-line" stroke-width="3.2" fill="none" />

          <path d="M 62,120 Q 64,110 72,104" class="vector-path" stroke-width="1.5" />
        `;
        break;
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160" width="${width}" height="${height}" class="exercise-mannequin-svg" style="display: block; width: 100%; height: 100%; background: #080808;">
        ${animationStyle}
        <!-- Gradiente de profundidad de fondo -->
        <radialGradient id="mannequinGlow_${uid}" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stop-color="rgba(255, 255, 255, 0.04)" />
          <stop offset="100%" stop-color="rgba(8, 8, 8, 0)" />
        </radialGradient>
        <rect width="200" height="160" fill="url(#mannequinGlow_${uid})" />
        
        <!-- Contenido Biomecánico del Monigote -->
        ${content}
      </svg>
    `;
  }

  /**
   * Devuelve un Data URI para ser usado directamente en etiquetas <img src="...">
   */
  static getDataUri(exercise) {
    const rawSvg = this.getSvg(exercise);
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(rawSvg);
  }
}
