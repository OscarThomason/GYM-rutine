// Script para procesar y optimizar el dataset de exercises.json de exercemus
const fs = require('fs');
const path = require('path');

const rawData = JSON.parse(fs.readFileSync('./temp_exercises/exercises.json', 'utf8'));

// Mapeo de traducciones y categorías
const categoryMap = {
  strength: 'Fuerza',
  stretching: 'Estiramiento',
  plyometrics: 'Pliometría',
  strongman: 'Strongman',
  cardio: 'Cardio',
  'olympic weightlifting': 'Halterofilia',
  crossfit: 'CrossFit',
  calisthenics: 'Calistenia'
};

const muscleMapEs = {
  chest: 'Pecho',
  'serratus anterior': 'Serrato anterior',
  lats: 'Dorsales',
  traps: 'Trapecios',
  'middle back': 'Espalda media',
  'lower back': 'Espalda baja',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebrazos',
  brachialis: 'Braquial',
  quads: 'Cuádriceps',
  hamstrings: 'Isquiotibiales',
  glutes: 'Glúteos',
  calves: 'Pantorrillas',
  soleus: 'Sóleo',
  abs: 'Abdominales',
  obliques: 'Oblicuos',
  shoulders: 'Hombros',
  neck: 'Cuello',
  abductors: 'Abductores',
  adductors: 'Aductores'
};

const equipmentMapEs = {
  none: 'Sin equipo / Corporal',
  barbell: 'Barra',
  dumbbell: 'Mancuerna',
  cable: 'Polea / Cable',
  machine: 'Máquina',
  kettlebell: 'Pesa rusa (Kettlebell)',
  'bands / resistance bands': 'Bandas de resistencia',
  'medicine ball': 'Balón medicinal',
  'exercise ball': 'Pelota de ejercicio',
  ez_curl_bar: 'Barra EZ',
  other: 'Otro'
};

// Imágenes de respaldo de alta calidad temáticas por grupo muscular
const muscleImagesFallback = {
  chest: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&auto=format&fit=crop&q=80',
  back: 'https://images.unsplash.com/photo-1603287681836-b174ce5074c2?w=800&auto=format&fit=crop&q=80',
  legs: 'https://images.unsplash.com/photo-1434608519344-49d77a699e1d?w=800&auto=format&fit=crop&q=80',
  calves: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&auto=format&fit=crop&q=80',
  shoulders: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800&auto=format&fit=crop&q=80',
  arms: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&auto=format&fit=crop&q=80',
  core: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&auto=format&fit=crop&q=80',
  default: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&auto=format&fit=crop&q=80'
};

function extractYouTubeId(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

// Determinar grupo muscular general
function getMuscleGroup(primaryMuscles) {
  if (!primaryMuscles || primaryMuscles.length === 0) return 'chest';
  const m = primaryMuscles[0];
  for (const [group, muscles] of Object.entries(rawData.muscle_groups)) {
    if (muscles.includes(m)) return group;
  }
  return 'chest';
}

const exercises = rawData.exercises.map((ex, index) => {
  const muscleGroup = getMuscleGroup(ex.primary_muscles);
  const videoId = extractYouTubeId(ex.video);
  
  // Si tiene video de YouTube, usamos su miniatura
  let imageUrl = null;
  if (videoId) {
    imageUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  } else if (ex.images && ex.images.length > 0) {
    imageUrl = ex.images[0];
  } else {
    imageUrl = muscleImagesFallback[muscleGroup] || muscleImagesFallback.default;
  }

  const primaryMusclesEs = (ex.primary_muscles || []).map(m => muscleMapEs[m] || m);
  const secondaryMusclesEs = (ex.secondary_muscles || []).map(m => muscleMapEs[m] || m);
  const equipmentEs = (ex.equipment || []).map(eq => equipmentMapEs[eq] || eq);

  return {
    id: `ex_${index + 1}_${ex.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
    name: ex.name,
    category: ex.category || 'strength',
    category_es: categoryMap[ex.category] || ex.category || 'Fuerza',
    muscle_group: muscleGroup,
    primary_muscles: ex.primary_muscles || [],
    primary_muscles_es: primaryMusclesEs,
    secondary_muscles: ex.secondary_muscles || [],
    secondary_muscles_es: secondaryMusclesEs,
    equipment: ex.equipment || ['none'],
    equipment_es: equipmentEs,
    description: ex.description || '',
    instructions: ex.instructions || [],
    tips: ex.tips || [],
    video: ex.video || null,
    video_id: videoId,
    image: imageUrl,
    default_sets: 4,
    default_reps: 10,
    default_rest: 60 // 60 segundos
  };
});

console.log(`Procesados ${exercises.length} ejercicios.`);

const outDir = path.join(__dirname, 'js', 'data');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const jsContent = `// Base de datos de ejercicios de GYM-RUTINE (Consumida y adaptada de exercemus/exercises)
export const EXERCISES = ${JSON.stringify(exercises, null, 2)};

export const MUSCLE_GROUPS = ${JSON.stringify(rawData.muscle_groups, null, 2)};

export const MUSCLES = ${JSON.stringify(rawData.muscles, null, 2)};

export const CATEGORIES = ${JSON.stringify(rawData.categories, null, 2)};

export function findExerciseById(id) {
  return EXERCISES.find(e => e.id === id);
}

export function searchExercises(query, filterGroup = 'all', filterEquipment = 'all') {
  const q = query.trim().toLowerCase();
  return EXERCISES.filter(ex => {
    const matchQuery = !q || 
      ex.name.toLowerCase().includes(q) || 
      ex.primary_muscles.some(m => m.toLowerCase().includes(q)) ||
      ex.primary_muscles_es.some(m => m.toLowerCase().includes(q));
    
    const matchGroup = filterGroup === 'all' || ex.muscle_group === filterGroup;
    const matchEquipment = filterEquipment === 'all' || ex.equipment.includes(filterEquipment);

    return matchQuery && matchGroup && matchEquipment;
  });
}
`;

fs.writeFileSync(path.join(outDir, 'exercises.js'), jsContent, 'utf8');
console.log('Archivo js/data/exercises.js generado con éxito.');
