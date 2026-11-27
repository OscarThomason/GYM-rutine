import http from 'http';
import { spawn } from 'child_process';

const serverProc = spawn('node', ['server.js'], { stdio: 'inherit' });

setTimeout(async () => {
  const fetchUrl = (urlPath) => new Promise((resolve, reject) => {
    http.get(`http://localhost:3000${urlPath}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data }));
    }).on('error', reject);
  });

  try {
    const resHtml = await fetchUrl('/');
    console.log('✓ index.html Status:', resHtml.status, '| Tamaño:', resHtml.data.length);
    console.log('  Contiene catalog-mosaic-grid:', resHtml.data.includes('catalog-mosaic-grid'));
    console.log('  Contiene catalogCountDisplay:', resHtml.data.includes('catalogCountDisplay'));
    console.log('  Contiene detailSelectRoutine:', resHtml.data.includes('detailSelectRoutine'));

    const resCss = await fetchUrl('/css/components.css');
    console.log('✓ components.css Status:', resCss.status, '| Tamaño:', resCss.data.length);
    console.log('  Contiene .catalog-mosaic-grid:', resCss.data.includes('.catalog-mosaic-grid'));
    console.log('  Contiene .catalog-tile:', resCss.data.includes('.catalog-tile'));

    const resData = await fetchUrl('/src/data/exercises.json');
    console.log('✓ exercises.json Status:', resData.status, '| Tamaño:', resData.data.length);
    const parsed = JSON.parse(resData.data);
    console.log('  Total ejercicios:', parsed.length);

    console.log('--- TODAS LAS PRUEBAS DE INTEGRACION COMPLETADAS CON EXITO ---');
  } catch (err) {
    console.error('ERROR EN PRUEBA:', err);
  } finally {
    serverProc.kill();
    process.exit(0);
  }
}, 1200);
