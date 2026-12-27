const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, '../web', q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(f)]); r.end(fs.readFileSync(f)); }).listen(8123);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  await p.route(/googleapis/, r => r.abort()); await p.addInitScript(fs.readFileSync(__dirname + '/falso.js', 'utf8'));
  await p.goto('http://localhost:8123/'); await p.waitForSelector('.billete'); await p.screenshot({ path: '/tmp/m1.png' });
  await p.goto('http://localhost:8123/#prueba'); await p.click('#ir'); await p.screenshot({ path: '/tmp/m2.png' });
  const datos = JSON.parse(fs.readFileSync(__dirname + '/../web/datos/prueba.json')).partes.flatMap(x => x.pasos);
  for (let i = 0; i < datos.length; i++) {
    const e = datos[i];
    if (i === 5) { await p.reload(); await p.click('#ir'); }
    const bien = !['B2', 'C1'].includes(e.nivel);
    if (e.t === 'op' || e.preguntas) for (const [n, q] of (e.preguntas ?? [e]).entries()) await p.locator(`.pregunta[data-n="${n}"] button`).filter({ hasText: new RegExp('^' + (['B2', 'C1'].includes(q.nivel) ? 'No lo sé' : q.o[0].replace(/[.?']/g, '.')) + '$') }).click();
    else if (e.t === 'frase') { if (!bien) { await p.click('#extra'); continue; } await p.fill('#respuesta', { 'Tengo': 'I have to get up early tomorrow', 'A mi h': 'my brother does not like coffee.', 'Te lla': 'I will call you when I get home', 'Nunca ': "I've never been to London" }[Object.keys({ 'Tengo': 1, 'A mi h': 1, 'Te lla': 1, 'Nunca ': 1 }).find(k => e.es.startsWith(k))]); }
    else { await p.fill('textarea', 'word '.repeat(60)); await p.click('#principal'); await p.waitForSelector('.correccion'); }
    await p.click('#principal');
  }
  await p.waitForSelector('.barras'); console.log(await p.innerText('h1'), await p.innerText('.barras')); await p.screenshot({ path: '/tmp/m3.png', fullPage: true });
  await p.setViewportSize({ width: 1100, height: 760 }); await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; }); 
  await p.waitForTimeout(900); console.log(await p.evaluate(() => Object.keys(JSON.parse(localStorage.__bd))));
  await p.evaluate(() => { almacen.docs = {}; location.hash = '#hoy'; }); await p.waitForTimeout(200); await p.screenshot({ path: '/tmp/m4.png' });
  console.log('desborde', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
