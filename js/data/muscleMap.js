// Mapeo anatómico y configuración de SVG para GYM-RUTINE

// Puntos de medición corporal en cm
export const BODY_MEASUREMENT_POINTS = [
  { id: "neck", name: "Cuello", defaultVal: 38, unit: "cm", x: 150, y: 55, align: "right" },
  { id: "chest", name: "Pecho", defaultVal: 104, unit: "cm", x: 150, y: 115, align: "right" },
  { id: "arm_left", name: "Brazo / Bíceps", defaultVal: 38, unit: "cm", x: 92, y: 145, align: "left" },
  { id: "forearm_left", name: "Antebrazo", defaultVal: 30, unit: "cm", x: 70, y: 195, align: "left" },
  { id: "waist", name: "Cintura", defaultVal: 82, unit: "cm", x: 150, y: 185, align: "right" },
  { id: "hips", name: "Cadera", defaultVal: 98, unit: "cm", x: 150, y: 220, align: "right" },
  { id: "thigh_left", name: "Pierna / Muslo", defaultVal: 60, unit: "cm", x: 118, y: 285, align: "left" },
  { id: "calf_left", name: "Pantorrilla", defaultVal: 39, unit: "cm", x: 110, y: 390, align: "left" },
  { id: "back", name: "Espalda", defaultVal: 115, unit: "cm", x: 150, y: 100, align: "right", view: "back" }
];

// Mapeo de músculos de la BD a regiones de la silueta SVG
export const EXERCISE_MUSCLE_TO_SVG = {
  chest: ["chest_left", "chest_right"],
  "serratus anterior": ["obliques_left", "obliques_right"],
  shoulders: ["deltoid_left", "deltoid_right", "deltoid_back_left", "deltoid_back_right"],
  biceps: ["biceps_left", "biceps_right"],
  triceps: ["triceps_back_left", "triceps_back_right", "triceps_left", "triceps_right"],
  forearms: ["forearm_left", "forearm_right", "forearm_back_left", "forearm_back_right"],
  brachialis: ["biceps_left", "biceps_right"],
  abs: ["abs_upper", "abs_mid", "abs_lower"],
  obliques: ["obliques_left", "obliques_right"],
  lats: ["lats_left", "lats_right", "lats_back_left", "lats_back_right"],
  traps: ["traps_front", "traps_back"],
  "middle back": ["middle_back"],
  "lower back": ["lower_back"],
  glutes: ["glutes_left", "glutes_right"],
  quads: ["quads_left", "quads_right"],
  hamstrings: ["hamstrings_left", "hamstrings_right"],
  calves: ["calves_front_left", "calves_front_right", "calves_back_left", "calves_back_right"],
  soleus: ["calves_front_left", "calves_front_right", "calves_back_left", "calves_back_right"],
  neck: ["neck_front", "neck_back"]
};

// Generador del SVG anatómico estilizado
export function renderBodySvg(options = {}) {
  const {
    view = "front", // 'front' o 'back'
    highlightMuscles = {}, // { chest: 0.8, triceps: 0.5 } intensidad 0..1
    showMeasurementLines = false,
    measurements = {},
    interactive = false,
    monochrome = false
  } = options;

  const isFront = view === "front";
  const primaryAccent = monochrome ? "#FFFFFF" : "#A64B23";
  const glowAccent = monochrome ? "#FFFFFF" : "#FF6B35";

  // Función auxiliar para color del músculo
  function getMuscleFill(muscleKey) {
    let intensity = 0;
    for (const [exMuscle, svgParts] of Object.entries(EXERCISE_MUSCLE_TO_SVG)) {
      if (svgParts.includes(muscleKey) && highlightMuscles[exMuscle]) {
        intensity = Math.max(intensity, highlightMuscles[exMuscle]);
      }
    }
    if (intensity > 0) {
      if (monochrome) {
        const alpha = Math.min(1.0, 0.45 + intensity * 0.55);
        return `rgba(255, 255, 255, ${alpha})`;
      }
      // De naranja sutil a naranja neón brillante
      const alpha = Math.min(0.95, 0.35 + intensity * 0.6);
      return `rgba(255, 107, 53, ${alpha})`;
    }
    return monochrome ? "#101010" : "#1a1e24";
  }

  function getMuscleStroke(muscleKey) {
    let intensity = 0;
    for (const [exMuscle, svgParts] of Object.entries(EXERCISE_MUSCLE_TO_SVG)) {
      if (svgParts.includes(muscleKey) && highlightMuscles[exMuscle]) {
        intensity = Math.max(intensity, highlightMuscles[exMuscle]);
      }
    }
    if (intensity > 0) {
      return monochrome ? "#FFFFFF" : "#FF8C5A";
    }
    return monochrome ? "#1e1e1e" : "#2a313d";
  }

  if (isFront) {
    return `
    <svg class="body-svg body-svg-front" viewBox="0 0 300 480" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      <!-- Cabeza y Cuello -->
      <path id="head" d="M150,15 C138,15 130,28 130,42 C130,55 138,68 150,68 C162,68 170,55 170,42 C170,28 162,15 150,15 Z" fill="#14171d" stroke="#2a313d" stroke-width="1.5" />
      <path id="neck_front" d="M141,66 L159,66 L163,82 L137,82 Z" fill="${getMuscleFill('neck_front')}" stroke="${getMuscleStroke('neck_front')}" stroke-width="1.2" />

      <!-- Trapecios Frontales -->
      <path id="traps_front" d="M137,82 L141,66 L159,66 L163,82 L185,92 L115,92 Z" fill="${getMuscleFill('traps_front')}" stroke="${getMuscleStroke('traps_front')}" stroke-width="1.2" />

      <!-- Hombros / Deltoides -->
      <path id="deltoid_left" d="M115,92 Q98,95 90,118 Q85,135 94,142 Q105,142 108,124 Q111,105 115,92 Z" fill="${getMuscleFill('deltoid_left')}" stroke="${getMuscleStroke('deltoid_left')}" stroke-width="1.2" />
      <path id="deltoid_right" d="M185,92 Q202,95 210,118 Q215,135 206,142 Q195,142 192,124 Q189,105 185,92 Z" fill="${getMuscleFill('deltoid_right')}" stroke="${getMuscleStroke('deltoid_right')}" stroke-width="1.2" />

      <!-- Pectorales -->
      <path id="chest_left" d="M149,94 L118,94 Q112,118 114,136 Q135,144 149,136 Z" fill="${getMuscleFill('chest_left')}" stroke="${getMuscleStroke('chest_left')}" stroke-width="1.2" />
      <path id="chest_right" d="M151,94 L182,94 Q188,118 186,136 Q165,144 151,136 Z" fill="${getMuscleFill('chest_right')}" stroke="${getMuscleStroke('chest_right')}" stroke-width="1.2" />

      <!-- Abdominales & Oblicuos -->
      <path id="abs_upper" d="M134,142 L149,140 L166,142 L165,160 L149,162 L135,160 Z" fill="${getMuscleFill('abs_upper')}" stroke="${getMuscleStroke('abs_upper')}" stroke-width="1" />
      <path id="abs_mid" d="M135,164 L149,163 L165,164 L164,182 L149,183 L136,182 Z" fill="${getMuscleFill('abs_mid')}" stroke="${getMuscleStroke('abs_mid')}" stroke-width="1" />
      <path id="abs_lower" d="M136,185 L149,184 L164,185 L160,208 L149,215 L140,208 Z" fill="${getMuscleFill('abs_lower')}" stroke="${getMuscleStroke('abs_lower')}" stroke-width="1" />
      
      <path id="obliques_left" d="M116,140 Q118,175 125,208 Q135,210 137,185 Q135,155 133,142 Z" fill="${getMuscleFill('obliques_left')}" stroke="${getMuscleStroke('obliques_left')}" stroke-width="1" />
      <path id="obliques_right" d="M184,140 Q182,175 175,208 Q165,210 163,185 Q165,155 167,142 Z" fill="${getMuscleFill('obliques_right')}" stroke="${getMuscleStroke('obliques_right')}" stroke-width="1" />

      <!-- Brazos: Bíceps y Antebrazos -->
      <path id="biceps_left" d="M93,144 Q88,165 89,185 Q98,187 103,172 Q106,155 104,144 Z" fill="${getMuscleFill('biceps_left')}" stroke="${getMuscleStroke('biceps_left')}" stroke-width="1.2" />
      <path id="biceps_right" d="M207,144 Q212,165 211,185 Q202,187 197,172 Q194,155 196,144 Z" fill="${getMuscleFill('biceps_right')}" stroke="${getMuscleStroke('biceps_right')}" stroke-width="1.2" />

      <path id="forearm_left" d="M89,188 Q78,215 76,245 Q86,248 93,230 Q97,208 98,188 Z" fill="${getMuscleFill('forearm_left')}" stroke="${getMuscleStroke('forearm_left')}" stroke-width="1.2" />
      <path id="forearm_right" d="M211,188 Q222,215 224,245 Q214,248 207,230 Q203,208 202,188 Z" fill="${getMuscleFill('forearm_right')}" stroke="${getMuscleStroke('forearm_right')}" stroke-width="1.2" />

      <!-- Manos -->
      <path id="hand_left" d="M75,246 Q70,265 74,272 Q81,274 85,260 Q86,250 85,246 Z" fill="#14171d" stroke="#2a313d" stroke-width="1" />
      <path id="hand_right" d="M225,246 Q230,265 226,272 Q219,274 215,260 Q214,250 215,246 Z" fill="#14171d" stroke="#2a313d" stroke-width="1" />

      <!-- Cadera y Pelvis -->
      <path id="pelvis" d="M126,210 L174,210 L168,235 L132,235 Z" fill="#14171d" stroke="#2a313d" stroke-width="1" />

      <!-- Piernas: Cuádriceps -->
      <path id="quads_left" d="M128,225 Q115,265 118,320 Q132,328 143,320 Q146,265 142,225 Z" fill="${getMuscleFill('quads_left')}" stroke="${getMuscleStroke('quads_left')}" stroke-width="1.2" />
      <path id="quads_right" d="M172,225 Q185,265 182,320 Q168,328 157,320 Q154,265 158,225 Z" fill="${getMuscleFill('quads_right')}" stroke="${getMuscleStroke('quads_right')}" stroke-width="1.2" />

      <!-- Rodillas -->
      <ellipse cx="132" cy="330" rx="8" ry="6" fill="#161920" stroke="#2a313d" stroke-width="1" />
      <ellipse cx="168" cy="330" rx="8" ry="6" fill="#161920" stroke="#2a313d" stroke-width="1" />

      <!-- Piernas: Pantorrillas Frontales (Tibial / Gemelo lateral) -->
      <path id="calves_front_left" d="M125,338 Q114,370 120,425 Q130,428 135,420 Q141,375 138,338 Z" fill="${getMuscleFill('calves_front_left')}" stroke="${getMuscleStroke('calves_front_left')}" stroke-width="1.2" />
      <path id="calves_front_right" d="M175,338 Q186,370 180,425 Q170,428 165,420 Q159,375 162,338 Z" fill="${getMuscleFill('calves_front_right')}" stroke="${getMuscleStroke('calves_front_right')}" stroke-width="1.2" />

      <!-- Pies -->
      <path id="foot_left" d="M118,427 Q110,448 112,455 Q125,457 134,445 Q134,432 133,427 Z" fill="#14171d" stroke="#2a313d" stroke-width="1" />
      <path id="foot_right" d="M182,427 Q190,448 188,455 Q175,457 166,445 Q166,432 167,427 Z" fill="#14171d" stroke="#2a313d" stroke-width="1" />
    </svg>
    `;
  } else {
    // Vista Dorsal / Espalda
    return `
    <svg class="body-svg body-svg-back" viewBox="0 0 300 480" xmlns="http://www.w3.org/2000/svg">
      <!-- Cabeza y Cuello Posterior -->
      <path id="head_back" d="M150,15 C138,15 130,28 130,42 C130,55 138,68 150,68 C162,68 170,55 170,42 C170,28 162,15 150,15 Z" fill="#14171d" stroke="#2a313d" stroke-width="1.5" />
      <path id="neck_back" d="M141,66 L159,66 L163,82 L137,82 Z" fill="${getMuscleFill('neck_back')}" stroke="${getMuscleStroke('neck_back')}" stroke-width="1.2" />

      <!-- Trapecios Posteriores (Rombo Clásico) -->
      <path id="traps_back" d="M150,72 L178,92 L150,148 L122,92 Z" fill="${getMuscleFill('traps_back')}" stroke="${getMuscleStroke('traps_back')}" stroke-width="1.2" />

      <!-- Deltoides Posteriores -->
      <path id="deltoid_back_left" d="M122,92 Q100,95 90,118 Q86,135 94,142 Q105,142 108,124 Q115,105 122,92 Z" fill="${getMuscleFill('deltoid_back_left')}" stroke="${getMuscleStroke('deltoid_back_left')}" stroke-width="1.2" />
      <path id="deltoid_back_right" d="M178,92 Q200,95 210,118 Q214,135 206,142 Q195,142 192,124 Q185,105 178,92 Z" fill="${getMuscleFill('deltoid_back_right')}" stroke="${getMuscleStroke('deltoid_back_right')}" stroke-width="1.2" />

      <!-- Dorsales (Lats) -->
      <path id="lats_back_left" d="M122,96 L148,145 L135,190 Q118,170 114,135 Q114,115 122,96 Z" fill="${getMuscleFill('lats_back_left')}" stroke="${getMuscleStroke('lats_back_left')}" stroke-width="1.2" />
      <path id="lats_back_right" d="M178,96 L152,145 L165,190 Q182,170 186,135 Q186,115 178,96 Z" fill="${getMuscleFill('lats_back_right')}" stroke="${getMuscleStroke('lats_back_right')}" stroke-width="1.2" />

      <!-- Espalda Media & Lumbar -->
      <path id="middle_back" d="M140,146 L160,146 L156,182 L144,182 Z" fill="${getMuscleFill('middle_back')}" stroke="${getMuscleStroke('middle_back')}" stroke-width="1" />
      <path id="lower_back" d="M142,184 L158,184 L162,215 L138,215 Z" fill="${getMuscleFill('lower_back')}" stroke="${getMuscleStroke('lower_back')}" stroke-width="1.2" />

      <!-- Tríceps Posterior -->
      <path id="triceps_back_left" d="M94,142 Q86,165 89,185 Q99,186 104,170 Q106,155 104,142 Z" fill="${getMuscleFill('triceps_back_left')}" stroke="${getMuscleStroke('triceps_back_left')}" stroke-width="1.2" />
      <path id="triceps_back_right" d="M206,142 Q214,165 211,185 Q201,186 196,170 Q194,155 196,142 Z" fill="${getMuscleFill('triceps_back_right')}" stroke="${getMuscleStroke('triceps_back_right')}" stroke-width="1.2" />

      <!-- Antebrazo Posterior -->
      <path id="forearm_back_left" d="M89,188 Q78,215 76,245 Q86,248 93,230 Q97,208 98,188 Z" fill="${getMuscleFill('forearm_back_left')}" stroke="${getMuscleStroke('forearm_back_left')}" stroke-width="1.2" />
      <path id="forearm_back_right" d="M211,188 Q222,215 224,245 Q214,248 207,230 Q203,208 202,188 Z" fill="${getMuscleFill('forearm_back_right')}" stroke="${getMuscleStroke('forearm_back_right')}" stroke-width="1.2" />

      <!-- Glúteos -->
      <path id="glutes_left" d="M149,215 L126,218 Q118,245 125,268 Q140,270 149,252 Z" fill="${getMuscleFill('glutes_left')}" stroke="${getMuscleStroke('glutes_left')}" stroke-width="1.2" />
      <path id="glutes_right" d="M151,215 L174,218 Q182,245 175,268 Q160,270 151,252 Z" fill="${getMuscleFill('glutes_right')}" stroke="${getMuscleStroke('glutes_right')}" stroke-width="1.2" />

      <!-- Isquiotibiales (Hamstrings) -->
      <path id="hamstrings_left" d="M126,270 Q118,300 122,326 Q135,328 143,322 Q146,290 145,265 Z" fill="${getMuscleFill('hamstrings_left')}" stroke="${getMuscleStroke('hamstrings_left')}" stroke-width="1.2" />
      <path id="hamstrings_right" d="M174,270 Q182,300 178,326 Q165,328 157,322 Q154,290 155,265 Z" fill="${getMuscleFill('hamstrings_right')}" stroke="${getMuscleStroke('hamstrings_right')}" stroke-width="1.2" />

      <!-- Gemelos / Pantorrillas Posteriores -->
      <path id="calves_back_left" d="M124,335 Q110,365 119,422 Q130,425 137,415 Q143,370 137,335 Z" fill="${getMuscleFill('calves_back_left')}" stroke="${getMuscleStroke('calves_back_left')}" stroke-width="1.2" />
      <path id="calves_back_right" d="M176,335 Q190,365 181,422 Q170,425 163,415 Q157,370 163,335 Z" fill="${getMuscleFill('calves_back_right')}" stroke="${getMuscleStroke('calves_back_right')}" stroke-width="1.2" />
    </svg>
    `;
  }
}

// Calcular intensidades musculares basadas en los ejercicios completados en una rutina
export function calculateWorkoutMuscleHeatmap(routine) {
  const heatmap = {};
  if (!routine || !routine.exercises) return heatmap;

  routine.exercises.forEach(ex => {
    // Contar series completadas
    const completedSets = (ex.sets || []).filter(s => s.completed).length;
    if (completedSets === 0) return;

    const baseWeight = completedSets / 4; // Intensidad proporcional

    // Músculos primarios reciben peso completo
    (ex.primaryMuscles || []).forEach(m => {
      heatmap[m] = Math.min(1.0, (heatmap[m] || 0) + baseWeight * 0.8);
    });

    // Músculos secundarios reciben 40%
    (ex.secondaryMuscles || []).forEach(m => {
      heatmap[m] = Math.min(1.0, (heatmap[m] || 0) + baseWeight * 0.4);
    });
  });

  return heatmap;
}
