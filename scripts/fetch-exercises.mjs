// Script de extracción de la biblioteca completa de ejercicios de SmartWorkout en español
// Extrae videos HD (videoDarkUrl), imágenes principales (image.uri) e instrucciones técnicas paso a paso en español.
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
  WARMUP: 'Calentamiento',
  CORE: 'Core',
  COMPOUND: 'Compuesto',
  ISOLATION: 'Aislamiento'
};

const EQUIPMENT_TRANSLATIONS = {
  dumbbell: 'Mancuernas',
  dumbbells: 'Mancuernas',
  barbell: 'Barra',
  cable: 'Polea',
  machine: 'Máquina',
  bodyweight: 'Peso corporal',
  body_weight: 'Peso corporal',
  none: 'Peso corporal',
  kettlebell: 'Pesa rusa',
  band: 'Banda elástica',
  bands: 'Banda elástica',
  resistance_band: 'Banda elástica',
  elastic_band: 'Banda elástica',
  smith: 'Multipower',
  smith_machine: 'Multipower',
  ez_bar: 'Barra Z',
  trap_bar: 'Barra hexagonal',
  hex_bar: 'Barra hexagonal',
  medicine_ball: 'Balón medicinal',
  stability_ball: 'Fitball',
  exercise_ball: 'Fitball',
  swiss_ball: 'Fitball',
  bosu: 'Bosu',
  bosu_ball: 'Bosu',
  bench: 'Banco',
  pull_up_bar: 'Barra de dominadas',
  pullup_bar: 'Barra de dominadas',
  chin_up_bar: 'Barra de dominadas',
  dip_bar: 'Paralelas',
  dip_bars: 'Paralelas',
  parallel_bars: 'Paralelas',
  parallettes: 'Paralelas bajas',
  foam_roller: 'Rodillo',
  suspension: 'TRX',
  trx: 'TRX',
  rings: 'Anillas',
  gymnastic_rings: 'Anillas',
  plate: 'Disco',
  weight_plate: 'Disco',
  ab_wheel: 'Rueda abdominal',
  ab_roller: 'Rueda abdominal',
  box: 'Cajón',
  plyo_box: 'Cajón pliométrico',
  step: 'Step',
  sled: 'Trineo',
  rope: 'Cuerda',
  battle_rope: 'Cuerda de batalla',
  jump_rope: 'Comba',
  landmine: 'Landmine',
  bar: 'Barra',
  wall: 'Pared',
  chair: 'Silla',
  mat: 'Colchoneta',
  mobility: 'Movilidad',
  warmup: 'Calentamiento'
};

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/html, */*;q=0.8',
  'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
};

function formatCategory(tags = []) {
  if (!tags || tags.length === 0) return 'Fuerza';
  const translated = tags
    .map(t => TAG_TRANSLATIONS[String(t).toUpperCase()] || t)
    .filter(Boolean);
  return translated.slice(0, 2).join(' • ') || 'Fuerza';
}

function translateSingleEquipment(eq) {
  const normalized = String(eq || '')
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_');
  if (!normalized) return 'Peso corporal';
  if (EQUIPMENT_TRANSLATIONS[normalized]) return EQUIPMENT_TRANSLATIONS[normalized];
  const clean = normalized.replace(/_/g, ' ');
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function formatEquipment(eqList = []) {
  if (!eqList || eqList.length === 0) return 'Peso corporal';
  return translateSingleEquipment(eqList[0]);
}

function cleanMediaUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http')) return null;
  // Eliminar sufijos comunes de miniaturas reducidas si existieran
  return trimmed
    .replace(/-\d+x\d+(?=\.(jpg|jpeg|png|webp|gif))/i, '')
    .replace(/[?&](w|width|h|height|q|quality)=\d+/gi, '')
    .replace(/\?$/, '');
}

async function fetchWithRetry(url, retries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(url, { headers: HEADERS, signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) return res;
      if (res.status === 404) return res;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    if (attempt < retries) {
      await new Promise(r => setTimeout(r, 350 * attempt));
    }
  }
  throw lastError;
}

async function fetchCategory(category) {
  const url = `https://smartworkout.app/es/biblioteca-ejercicios/${category.slug}`;
  console.log(`[CATEGORÍA] Descargando ${category.name} (${url})...`);

  const res = await fetchWithRetry(url, 3);
  if (!res.ok) {
    throw new Error(`Error HTTP ${res.status} al descargar ${url}`);
  }

  const html = await res.text();
  const nextMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!nextMatch) {
    throw new Error(`No se encontró __NEXT_DATA__ en la página ${category.name}`);
  }

  const data = JSON.parse(nextMatch[1]);
  const buildId = data.buildId || 'smartworkout';
  const rawExercises = data.props?.pageProps?.exercises || [];
  console.log(`[OK] ${category.name}: ${rawExercises.length} ejercicios`);

  const mapped = rawExercises.map(raw => {
    const rawPath = raw.path || '';
    const slugId = rawPath.split('/').filter(Boolean).pop() || `ex_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const stillId = raw.stills && raw.stills.length > 0 ? raw.stills[0] : null;
    const stillUrl = stillId ? `https://api.smartworkout.app/asset/image/${stillId}` : null;
    const allStills = (raw.stills || []).map(id => `https://api.smartworkout.app/asset/image/${id}`);

    return {
      id: slugId,
      path: rawPath,
      name: raw.translations?.es || raw.name || slugId.replace(/-/g, ' '),
      name_es: raw.translations?.es || raw.name || slugId.replace(/-/g, ' '),
      englishName: raw.translations?.en || '',
      muscleGroup: category.name,
      muscle_group: decodeURIComponent(category.slug),
      muscles: [category.name],
      primaryMuscles: [category.name],
      category: formatCategory(raw.tags),
      equipment: formatEquipment(raw.equipment),
      equipments: (raw.equipment || []).map(translateSingleEquipment),
      image: cleanMediaUrl(stillUrl),
      hdImage: cleanMediaUrl(stillUrl),
      videoUrl: null,
      mediaUrl: cleanMediaUrl(stillUrl),
      stills: allStills,
      detailUrl: `https://smartworkout.app${rawPath}`,
      description: '',
      instructions: [],
      tips: [],
      tags: raw.tags || [],
      default_sets: 3,
      default_reps: 10,
      default_rest: 60
    };
  });

  return { buildId, exercises: mapped };
}

async function enrichExerciseDetail(ex, buildId) {
  if (!ex.path) return false;
  // Codificar cada segmento de la ruta por si contiene tildes (glúteos, bíceps, tríceps)
  const encodedPath = ex.path
    .split('/')
    .map(seg => encodeURIComponent(decodeURIComponent(seg)))
    .join('/');

  const jsonUrl = `https://smartworkout.app/_next/data/${buildId}${encodedPath}.json`;

  try {
    const res = await fetchWithRetry(jsonUrl, 3);
    if (!res.ok) return false;
    const data = await res.json();
    const detail = data?.pageProps?.exercise;
    if (!detail) return false;

    const videoDark = cleanMediaUrl(detail.videoDarkUrl);
    const videoLight = cleanMediaUrl(detail.videoLightUrl);
    const hdImg = cleanMediaUrl(detail.image?.uri);
    const thumb1 = cleanMediaUrl(detail.thumbnail1?.uri);
    const thumb2 = cleanMediaUrl(detail.thumbnail2?.uri);

    const bestVideo = videoDark || videoLight || null;
    const bestImage = hdImg || thumb1 || ex.image || null;

    if (bestVideo) ex.videoUrl = bestVideo;
    if (bestImage) {
      ex.hdImage = bestImage;
      ex.image = bestImage;
    }
    ex.mediaUrl = bestVideo || bestImage || null;

    // Actualizar stills si faltaban
    const extraStills = [hdImg, thumb1, thumb2].filter(Boolean);
    if (extraStills.length > 0) {
      ex.stills = [...new Set([...extraStills, ...(ex.stills || [])])];
    }

    // Extraer textos técnicos en español
    if (detail.descriptions?.es) {
      ex.description = String(detail.descriptions.es).trim();
    }
    if (Array.isArray(detail.instructions?.es) && detail.instructions.es.length > 0) {
      ex.instructions = detail.instructions.es.map(s => String(s).trim()).filter(Boolean);
    }
    if (Array.isArray(detail.tips?.es) && detail.tips.es.length > 0) {
      ex.tips = detail.tips.es.slice(0, 4).map(s => String(s).trim()).filter(Boolean);
    }

    return true;
  } catch {
    return false;
  }
}

async function runPool(items, concurrency, workerFn) {
  let nextIndex = 0;
  let completed = 0;
  let enriched = 0;
  const total = items.length;

  async function worker() {
    while (nextIndex < total) {
      const idx = nextIndex++;
      const ok = await workerFn(items[idx], idx);
      completed++;
      if (ok) enriched++;
      if (completed % 100 === 0 || completed === total) {
        console.log(`[DETALLES HD] Progreso: ${completed}/${total} (${enriched} enriquecidos con video/pasos)`);
      }
    }
  }

  const workers = Array.from({ length: concurrency }, () => worker());
  await Promise.all(workers);
  return enriched;
}

async function run() {
  console.log('--- INICIANDO EXTRACCIÓN HD DE BIBLIOTECA SMARTWORKOUT ---');
  const exercisesMap = new Map();
  let detectedBuildId = 'smartworkout';

  for (const cat of CATEGORIES) {
    try {
      const { buildId, exercises: list } = await fetchCategory(cat);
      if (buildId) detectedBuildId = buildId;
      for (const item of list) {
        if (!exercisesMap.has(item.id)) {
          exercisesMap.set(item.id, item);
        } else {
          const existing = exercisesMap.get(item.id);
          if (!existing.muscles.includes(cat.name)) {
            existing.muscles.push(cat.name);
          }
          if (!existing.image && item.image) {
            existing.image = item.image;
            existing.hdImage = item.hdImage;
            existing.mediaUrl = item.mediaUrl;
            existing.stills = item.stills;
          }
        }
      }
    } catch (err) {
      console.error(`[ERROR] Falló extracción para ${cat.name}:`, err.message);
    }
  }

  const uniqueExercises = Array.from(exercisesMap.values());
  console.log(`\n[LISTADO] ${uniqueExercises.length} ejercicios únicos recolectados. BuildId: ${detectedBuildId}`);
  console.log('[DETALLES HD] Consultando páginas de detalle para extraer videos MP4 HD e instrucciones en español...');

  const enrichedCount = await runPool(uniqueExercises, 24, (ex) => enrichExerciseDetail(ex, detectedBuildId));

  // Limpiar propiedad auxiliar `path` antes de guardar
  const finalExercises = uniqueExercises.map(({ path: _ignoredPath, ...rest }) => rest);

  const withVideo = finalExercises.filter(e => Boolean(e.videoUrl)).length;
  const withInstructions = finalExercises.filter(e => e.instructions && e.instructions.length > 0).length;
  const withImage = finalExercises.filter(e => Boolean(e.image)).length;

  console.log(`\n[RESUMEN HD]`);
  console.log(`  • Total ejercicios: ${finalExercises.length}`);
  console.log(`  • Enriquecidos con detalle: ${enrichedCount}`);
  console.log(`  • Con video MP4 HD: ${withVideo}`);
  console.log(`  • Con imagen HD: ${withImage}`);
  console.log(`  • Con instrucciones en español: ${withInstructions}`);

  // Guardar archivos finales
  const srcDataDir = path.join(projectRoot, 'src', 'data');
  const jsDataDir = path.join(projectRoot, 'js', 'data');
  fs.mkdirSync(srcDataDir, { recursive: true });
  fs.mkdirSync(jsDataDir, { recursive: true });

  const srcFilePath = path.join(srcDataDir, 'exercises.json');
  const jsFilePath = path.join(jsDataDir, 'exercises.json');
  const jsModulePath = path.join(jsDataDir, 'exercises.js');

  const prettyJson = JSON.stringify(finalExercises, null, 2);
  const compactJson = JSON.stringify(finalExercises);

  fs.writeFileSync(srcFilePath, prettyJson, 'utf-8');
  fs.writeFileSync(jsFilePath, compactJson, 'utf-8');

  const jsModuleCode = `// Catálogo Oficial de Ejercicios SmartWorkout en Español (${finalExercises.length} ejercicios con video HD e instrucciones)
export const EXERCISES = ${compactJson};

export function findExerciseById(id) {
  return EXERCISES.find(e => e.id === id);
}

export function searchExercises(query = '', filterGroup = 'all', filterEquipment = 'all') {
  const q = (query || '').trim().toLowerCase();
  const group = (filterGroup || 'all').toLowerCase();
  const equip = (filterEquipment || 'all').toLowerCase();

  return EXERCISES.filter(ex => {
    const matchQuery = !q ||
      (ex.name && ex.name.toLowerCase().includes(q)) ||
      (ex.name_es && ex.name_es.toLowerCase().includes(q)) ||
      (ex.englishName && ex.englishName.toLowerCase().includes(q)) ||
      (ex.category && ex.category.toLowerCase().includes(q)) ||
      (ex.equipment && ex.equipment.toLowerCase().includes(q)) ||
      (ex.muscles && ex.muscles.some(m => m.toLowerCase().includes(q)));

    let matchGroup = true;
    if (group !== 'all') {
      const exMuscles = (ex.muscles || [ex.muscleGroup || '']).map(m => m.toLowerCase());
      matchGroup = exMuscles.some(m => m.includes(group) || group.includes(m));
    }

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

  console.log(`\n[GUARDADO] src/data/exercises.json (${(fs.statSync(srcFilePath).size / 1024).toFixed(1)} KB)`);
  console.log(`[GUARDADO] js/data/exercises.json (${(fs.statSync(jsFilePath).size / 1024).toFixed(1)} KB)`);
  console.log(`[GUARDADO] js/data/exercises.js (${(fs.statSync(jsModulePath).size / 1024).toFixed(1)} KB)`);

  console.log('\n--- MUESTRA DEL PRIMER EJERCICIO ENRIQUECIDO ---');
  console.log(JSON.stringify(finalExercises[0], null, 2));
}

run().catch(err => {
  console.error('[FATAL]', err);
  process.exit(1);
});
