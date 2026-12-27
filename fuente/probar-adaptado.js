// uso: node probar-adaptado.js respuestas.json
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, '../web', q.url === '/' ? 'index.html' : q.url); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(f)]); r.end(fs.readFileSync(f)); }).listen(8124);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 700, height: 900 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.route(/googleapis/, r => r.abort()); await p.addInitScript(`if(!localStorage.__bd)localStorage.__bd=${JSON.stringify(JSON.stringify({ prueba: { avance: 50, respuestas: JSON.parse(fs.readFileSync(process.argv[2])), t: 1 } }))};`); await p.addInitScript(fs.readFileSync(__dirname + '/falso.js', 'utf8'));
  await p.goto('http://localhost:8124/#prueba'); await p.waitForSelector('#texto'); console.log(await p.innerText('main')); await p.screenshot({ path: '/tmp/r1.png', fullPage: true });
  console.log(await p.evaluate(() => [estado().leccion, Object.keys(tarjetas().c).length, JSON.stringify(Array.from({ length: 7 }, (_, d) => { const l = componer(28 + d); return [l.tipo, l.partes.reduce((a, x) => a + x.min, 0), l.partes.map(x => x.nombre + ' ' + x.pasos.length)]; }), null, 1), flojos(), refuerzo(5).map(x => x.id)]));
  await p.click('#texto'); await p.fill('textarea', 'word '.repeat(60)); await p.click('#principal'); await p.waitForSelector('.correccion'); await p.click('#salir'); await p.waitForTimeout(100);
  console.log(await p.innerText('h1'), await p.locator('#texto').count(), await p.evaluate(() => [almacen.leer('prueba').historial.length, almacen.leer('prueba').respuestas.length, estado().leccion]));
  await p.goto('http://localhost:8124/#hoy'); await p.waitForSelector('#empezar'); await p.screenshot({ path: '/tmp/r2.png' });
  await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
