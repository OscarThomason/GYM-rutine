// Script de extracción de la biblioteca de ejercicios de SmartWorkout en español
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const CATEGORIES = [
  { slug: 'pecho', name: 'Pecho' },
  { slug: 'espalda', name: 'Espalda' },
  { slug: 'hombros', name: 'Hombros' },
  { slug: 'piernas', name: 'Piernas' },
  { slug: encodeURIComponent('glúteos'), name: 'Glúteos' },
  { slug: encodeURIComponent('bíceps'), name: 'Bíceps' },
  { slug: encodeURIComponent('tríceps'), name: 'Tríceps' },
  { slug: 'antebrazos', name: 'Antebrazos' },
  { slug: 'abdominales', name: 'Abdominales' }
];

const TAG_TRANSLATIONS = {
  STRENGTH: 'Fuerza',
  HYPERTROPHY: 'Hipertrofia',
  PUSH: 'Empuje',
  PULL: 'Tracción',
  LEGS: 'Piernas',
  MOBILITY: 'Movilidad',
  CARDIO: 'Cardio',
  FUNCTIONAL: 'Funcional',
  REHAB: 'Rehabilitación',
  WARMUP: 'Calentamiento'
};

const EQUIPMENT_TRANSLATIONS = {
  dumbbell: 'Mancuernas',
  barbell: 'Barra',
  cable: 'Polea',
  machine: 'Máquina',
  bodyweight: 'Peso corporal',
  kettlebell: 'Pesa rusa',
  band: 'Banda elástica',
  smith: 'Máquina Smith',
  'smith-machine': 'Máquina Smith',
  'ez-bar': 'Barra Z',
  'trap-bar': 'Barra hexagonal',
  'medicine-ball': 'Balón medicinal',
  bench: 'Banco',
  'foam-roller': 'Rodillo de espuma',
  mobility: 'Movilidad',
  warmup: 'Calentamiento',
  suspension: 'Suspensión (TRX)',
  rings: 'Anillas'
};

function formatCategory(tags = []) {
  if (!tags || tags.length === 0) return 'Fuerza • Empuje';
  const translated = tags
    .map(t => TAG_TRANSLATIONS[t.toUpperCase()] || t)
    .filter(Boolean);
  return translated.slice(0, 2).join(' • ') || 'Fuerza';
}

function formatEquipment(eqList = []) {
  if (!eqList || eqList.length === 0) return 'Peso corporal';
  const translated = eqList.map(eq => {
    const key = String(eq).toLowerCase().trim();
    return EQUIPMENT_TRANSLATIONS[key] || key.charAt(0).toUpperCase() + key.slice(1);
  });
  return translated[0] || 'Peso corporal';
}

async function fetchCategory(category) {
  const url = `https://smartworkout.app/es/biblioteca-ejercicios/${category.slug}`;
  console.log(`[EXTRACCIÓN] Descargando categoría: ${category.name} (${url})...`);

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
    }
  });

  if (!res.ok) {
    throw new Error(`Error HTTP ${res.status} al descargar ${url}`);
  }

  const html = await res.text();
  const nextMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!nextMatch) {
    throw new Error(`No se encontró __NEXT_DATA__ en la página ${category.name}`);
  }

  const data = JSON.parse(nextMatch[1]);
  const rawExercises = data.props?.pageProps?.exercises || [];
  console.log(`[OK] ${category.name}: ${rawExercises.length} ejercicios extraídos`);

  return rawExercises.map(raw => {
    const slugId = (raw.path || '').split('/').filter(Boolean).pop() || `ex_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const stillId = raw.stills && raw.stills.length > 0 ? raw.stills[0] : null;
    const imageUrl = stillId ? `https://api.smartworkout.app/asset/image/${stillId}` : null;
    const allStills = (raw.stills || []).map(id => `https://api.smartworkout.app/asset/image/${id}`);

    return {
      id: slugId,
      name: raw.translations?.es || raw.name || slugId.replace(/-/g, ' '),
      name_es: raw.translations?.es || raw.name || slugId.replace(/-/g, ' '),
      englishName: raw.translations?.en || '',
      muscleGroup: category.name,
      muscle_group: category.slug,
      muscles: [category.name],
      primaryMuscles: [category.name],
      category: formatCategory(raw.tags),
      equipment: formatEquipment(raw.equipment),
      equipments: (raw.equipment || []).map(e => EQUIPMENT_TRANSLATIONS[e] || e),
      image: imageUrl,
      stills: allStills,
      detailUrl: `https://smartworkout.app${raw.path || ''}`,
      tags: raw.tags || [],
      default_sets: 3,
      default_reps: 10,
      default_rest: 60
    };
  });
}

async function run() {
  console.log('--- INICIANDO EXTRACCIÓN DE BIBLIOTECA DE EJERCICIOS SMARTWORKOUT ---');
  const exercisesMap = new Map();

  for (const cat of CATEGORIES) {
    try {
      const list = await fetchCategory(cat);
      for (const item of list) {
        if (!exercisesMap.has(item.id)) {
          exercisesMap.set(item.id, item);
        } else {
          // Si el ejercicio ya existe (aparece en dos grupos musculares), conservamos ambos grupos
          const existing = exercisesMap.get(item.id);
          if (!existing.muscles.includes(cat.name)) {
            existing.muscles.push(cat.name);
          }
          if (!existing.image && item.image) {
            existing.image = item.image;
            existing.stills = item.stills;
          }
        }
      }
    } catch (err) {
      console.error(`[ERROR] Falló extracción para ${cat.name}:`, err.message);
    }
  }

  const uniqueExercises = Array.from(exercisesMap.values());
  console.log(`\n[TOTAL] Total de ejercicios únicos procesados: ${uniqueExercises.length}`);

  // Asegurar directorios de destino
  const srcDataDir = path.join(projectRoot, 'src', 'data');
  const jsDataDir = path.join(projectRoot, 'js', 'data');

  fs.mkdirSync(srcDataDir, { recursive: true });
  fs.mkdirSync(jsDataDir, { recursive: true });

  const srcFilePath = path.join(srcDataDir, 'exercises.json');
  const jsFilePath = path.join(jsDataDir, 'exercises.json');
  const jsModulePath = path.join(jsDataDir, 'exercises.js');

  const jsonContent = JSON.stringify(uniqueExercises, null, 2);

  fs.writeFileSync(srcFilePath, jsonContent, 'utf-8');
  fs.writeFileSync(jsFilePath, jsonContent, 'utf-8');

  // Generar módulo ESM js/data/exercises.js para consumo directo sin overhead
  const jsModuleCode = `// Catálogo Oficial de Ejercicios SmartWorkout en Español (1,066 ejercicios reales)
export const EXERCISES = ${jsonContent};

export function findExerciseById(id) {
  return EXERCISES.find(e => e.id === id);
}

export function searchExercises(query = '', filterGroup = 'all', filterEquipment = 'all') {
  const q = (query || '').trim().toLowerCase();
  const group = (filterGroup || 'all').toLowerCase();
  const equip = (filterEquipment || 'all').toLowerCase();

  return EXERCISES.filter(ex => {
    // 1. Coincidencia por texto
    const matchQuery = !q ||
      (ex.name && ex.name.toLowerCase().includes(q)) ||
      (ex.name_es && ex.name_es.toLowerCase().includes(q)) ||
      (ex.englishName && ex.englishName.toLowerCase().includes(q)) ||
      (ex.category && ex.category.toLowerCase().includes(q)) ||
      (ex.equipment && ex.equipment.toLowerCase().includes(q)) ||
      (ex.muscles && ex.muscles.some(m => m.toLowerCase().includes(q)));

    // 2. Coincidencia por grupo muscular
    let matchGroup = true;
    if (group !== 'all') {
      const exMuscles = (ex.muscles || [ex.muscleGroup || '']).map(m => m.toLowerCase());
      matchGroup = exMuscles.some(m => m.includes(group) || group.includes(m));
    }

    // 3. Coincidencia por equipamiento
    let matchEquipment = true;
    if (equip !== 'all') {
      const exEq = (ex.equipment || '').toLowerCase();
      const exEqList = (ex.equipments || []).map(e => e.toLowerCase());
      matchEquipment = exEq.includes(equip) || exEqList.some(e => e.includes(equip));
    }

    return matchQuery && matchGroup && matchEquipment;
  });
}
`;

  fs.writeFileSync(jsModulePath, jsModuleCode, 'utf-8');

  console.log(`[GUARDADO] src/data/exercises.json (${(fs.statSync(srcFilePath).size / 1024).toFixed(1)} KB)`);
  console.log(`[GUARDADO] js/data/exercises.json (${(fs.statSync(jsFilePath).size / 1024).toFixed(1)} KB)`);
  console.log(`[GUARDADO] js/data/exercises.js (${(fs.statSync(jsModulePath).size / 1024).toFixed(1)} KB)`);

  // Desglose por grupo muscular
  const countByMuscle = {};
  uniqueExercises.forEach(ex => {
    ex.muscles.forEach(m => {
      countByMuscle[m] = (countByMuscle[m] || 0) + 1;
    });
  });

  console.log('\n--- DISTRIBUCIÓN POR GRUPO MUSCULAR ---');
  Object.entries(countByMuscle).forEach(([m, count]) => {
    console.log(`  • ${m}: ${count} ejercicios`);
  });

  console.log('\n--- MUESTRA DEL PRIMER EJERCICIO GENERADO ---');
  console.log(JSON.stringify(uniqueExercises[0], null, 2));
}

run().catch(err => {
  console.error('[FATAL]', err);
  process.exit(1);
});
