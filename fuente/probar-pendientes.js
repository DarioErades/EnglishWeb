/* Saltar un listening, ver el recordatorio, hacerlo y que desaparezca. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, '../web', q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(f)]); r.end(fs.readFileSync(f)); }).listen(8128);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.route(/googleapis/, r => r.abort()); await p.addInitScript(fs.readFileSync(__dirname + '/falso.js', 'utf8'));
  await p.goto('http://localhost:8128/'); await p.click('#directo'); await p.waitForSelector('#empezar');
  const ver = async (nombre, ok) => console.log(ok ? 'bien' : 'FALLO', nombre);
  await p.evaluate(() => { almacen.guardar('estado', { ...estado(), leccion: 36 }); pintar(); });
  await p.click('#empezar'); let saltados = 0, n = 0;
  while (await p.locator('#sesion').isVisible() && n++ < 60) {
    if (await p.locator('#dejar').count()) { if (!saltados++) await p.screenshot({ path: '/tmp/d1.png' }); await p.click('#dejar'); continue; }
    await p.evaluate(() => { document.querySelectorAll('#respuesta').forEach(x => { x.value = 'zzz'; x.dispatchEvent(new Event('input')); }); document.querySelectorAll('.pregunta').forEach(x => x.querySelector('button').click()); });
    await p.click('#principal'); await p.waitForTimeout(40);
    if (await p.locator('#aviso').isVisible().catch(() => false)) await p.click('#principal');
  }
  await ver('saltados ' + saltados, saltados >= 3 && await p.evaluate(() => audiosPendientes().length) === saltados);
  await ver('lección completada', await p.evaluate(() => estado().leccion) === 37);
  await p.click('#siguiente'); await p.screenshot({ path: '/tmp/d2.png' });
  await ver('recordatorio', /pendientes/.test(await p.innerText('h1')) && !await p.locator('#sesion').isVisible());
  await p.click('#fin'); await ver('se puede empezar igualmente', await p.locator('#sesion').isVisible()); await p.click('#salir');
  await p.waitForTimeout(900); await p.reload(); await p.waitForSelector('#pendientes'); await p.screenshot({ path: '/tmp/d3.png', fullPage: true });
  await ver('no se cuelan en otras lecciones', await p.evaluate(() => { const ids = audiosPendientes(); return Array.from({ length: 12 }, (_, i) => componer(37 + i)).every(l => l.partes.every(x => x.pasos.every(e => !ids.includes(e.id)))); }));
  await p.click('#pendientes'); await ver('se retoman todos', (await p.innerText('#puesto')).endsWith('/' + saltados)); await p.click('#dejar'); await p.click('#salir');
  await ver('al volver a saltarlo sigue pendiente', await p.evaluate(() => audiosPendientes().length) === saltados);
  await p.evaluate(() => audiosPendientes().forEach(id => anotarResultado({ id, t: curso.catalogo[id].t, ok: true })));
  await ver('hechos', await p.evaluate(() => { pintar(); return !audiosPendientes().length && !document.querySelector('#pendientes'); }));
  await ver('sin desborde', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
