const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, '../web', q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(f)]); r.end(fs.readFileSync(f)); }).listen(8123);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } });
  p.setDefaultTimeout(8000); p.on('pageerror', e => console.log('ERR', e.message));
  await p.route(/googleapis/, r => r.abort()); await p.addInitScript(fs.readFileSync(__dirname + '/falso.js', 'utf8'));
  await p.goto('http://localhost:8123/'); await p.click('#directo'); await p.waitForSelector('#empezar'); await p.screenshot({ path: '/tmp/c1.png', fullPage: true });
  console.log('componer', await p.evaluate(() => { const malos = []; for (let i = 0; i < 364; i++) { const l = componer(i); const n = l.partes.flatMap(x => x.pasos); if (!n.length || n.some(x => !x || !vistas[x.t])) malos.push(i); } return malos; }));
  await p.evaluate(() => { for (const t of Object.keys(TIPOS)) { const f = vistas[t]; vistas[t] = function (e, c) { window.__e = e; return f.call(this, e, c); }; } });
  await p.evaluate(() => { window.resolver = e => e.tareas.forEach((t, n) => t.items.forEach((x, i) => { const s = document.querySelector(`[data-s="${n}-${i}"]`), lista = [...document.querySelectorAll('.letras')][n]?.children; s.value = e.secciones ? 'ABCDEF'[x.r] : [...lista].find(li => li.textContent.slice(2) === t.o[x.r]).textContent[0]; s.onchange(); })); });
  const jugar = async (falla) => {
    let n = 0; const tipos = {};
    while (await p.locator('#sesion').isVisible() && n++ < 90) {
      const e = await p.evaluate(() => __e); tipos[e.t] = (tipos[e.t] ?? 0) + 1;
      const foto = !global['f' + e.t]; const mal = falla && n % 5 === 0 && !['mc', 'cloze', 'relaciona'].includes(e.t);
      if (e.t === 'op' || e.preguntas) await p.evaluate(mal => { (__e.preguntas ?? [__e]).forEach((q, i) => document.querySelectorAll(`.pregunta[data-n="${i}"] button`).forEach(b => { if (b.dataset.o === q.o[mal ? 1 : 0]) b.click(); })); }, mal);
      else if (e.t === 'orden') { for (const w of (await p.evaluate(() => expandir(__e.r[0])[0].replace(/[.?!]$/, '').split(' ')))) await p.evaluate(w => [...document.querySelectorAll('.banco button')].find(x => x.textContent === w).click(), w); }
      else if (e.t === 'relaciona') await p.evaluate(() => resolver(__e));
      else if (e.t === 'cloze') await p.evaluate(() => { [...(__e.frases ?? [__e.texto]).join(' ').matchAll(/\{(.+?)\}/g)].forEach((m, i) => document.querySelector(`[data-h="${i}"]`).value = m[1].split(':')[0].split('/')[0]); });
      else if (['habla', 'escribe'].includes(e.t)) { await p.fill('textarea', 'I went to the beach with my friends and it was a very nice day because the sun was hot'); await p.click('#principal'); await p.waitForSelector('.correccion'); }
      else if (await p.locator('#respuesta').count()) await p.fill('#respuesta', mal ? 'wrong answer here' : await p.evaluate(() => expandir((__e.r ?? [__e.en])[0])[0]));
      if (foto) { global['f' + e.t] = 1; await p.screenshot({ path: `/tmp/t-${e.t}.png` }); }
      await p.click('#principal'); await p.waitForTimeout(20);
      if (await p.locator('#aviso').isVisible().catch(() => false)) {
        const bien = await p.locator('#aviso').evaluate(x => x.className); if (!mal && bien !== 'bien' && e.t !== 'escucha') console.log('FALLO', JSON.stringify(e).slice(0, 200));
        if (mal && !global.fmal) { global.fmal = 1; await p.screenshot({ path: '/tmp/t-mal.png' }); if (await p.locator('#extra').isVisible()) { await p.click('#extra'); await p.waitForTimeout(100); console.log(await p.innerText('#aviso')); } }
        await p.click('#principal');
      }
    }
    return JSON.stringify(tipos);
  };
  for (const i of [0, 2, 41, 49, 55, 169]) {
    await p.evaluate(i => { almacen.guardar('estado', { ...estado(), leccion: i }); empezarLeccion(i); }, i);
    console.log(i, await jugar(i < 7), '|', (await p.innerText('h1')), await p.evaluate(() => estado().leccion));
    if (i === 0) await p.evaluate(() => { const c = tarjetas().c; for (const k in c) c[k][1] = '2020-01-01'; almacen.guardar('tarjetas', { c }); });
    if (i === 1) await p.evaluate(() => { const c = tarjetas().c; for (const k in c) c[k][1] = '2020-01-01'; almacen.guardar('tarjetas', { c }); });
  }
  await p.evaluate(() => practicar('x', [{ t: 'frase', es: 'Voy a casa pronto.', r: ['I am going home soon'], id: 'f:0:0' }]));
  await p.fill('#respuesta', 'I go home soon'); await p.keyboard.press('Enter'); await p.screenshot({ path: '/tmp/t-mal2.png' }); await p.waitForTimeout(150); console.log(await p.innerText('#aviso')); await p.click('#principal'); console.log('cerrada', !(await p.locator('#sesion').isVisible()));
  await p.evaluate(() => almacen.guardar('estado', { ...estado(), leccion: 30 }));
  for (const h of ['plan', 'examen', 'practicar', 'progreso', 'hoy']) { await p.goto('http://localhost:8123/#' + h); await p.waitForTimeout(150); await p.screenshot({ path: `/tmp/p-${h}.png`, fullPage: h !== 'plan' }); console.log(h, 'desborde', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)); }
  await p.goto('http://localhost:8123/#practicar'); await p.click('text=Conversación'); await p.fill('#mensaje', 'hello'); await p.click('text=Enviar'); await p.waitForTimeout(100); console.log(await p.innerText('.chat'));
  await p.waitForTimeout(900); const antes = await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('lineab2')) localStorage.removeItem(k); return 1; });
  await p.goto('http://localhost:8123/#hoy'); await p.reload(); await p.waitForSelector('#empezar'); console.log('recuperado de la cuenta', await p.evaluate(() => [estado().leccion, Object.keys(tarjetas().c).length, Object.keys(propias().c).length]));
  await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
