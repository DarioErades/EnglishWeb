// Resuelve bien todo el material de examen y comprueba que el corrector lo da por bueno
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(__dirname, '../web', q.url === '/' ? 'index.html' : q.url.split('?')[0]);
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.setHeader('content-type', TIPO[path.extname(f)]); r.end(fs.readFileSync(f));
  }).listen(8126);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } });
  p.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; });
  await p.route(/googleapis/, r => r.abort());
  await p.goto('http://localhost:8126/');
  await p.waitForSelector('#directo');
  const r = await p.evaluate(async () => {
    const malos = [], cuenta = {}, esperar = () => new Promise(f => setTimeout(f));
    const huecos = e => [...(e.frases ?? [e.texto]).join(' ').matchAll(/\{(.+?)\}/g)].map(m => m[1].split(':')[0].split('/')[0]);
    const pulsar = (i, texto) => $$(`.pregunta[data-n="${i}"] button`).find(x => x.dataset.o === texto).click();
    const relacionar = e => e.tareas.forEach((t, n) => t.items.forEach((x, i) => {
      const s = $(`[data-s="${n}-${i}"]`);
      if (!s) return malos.push(`${e.id} sin hueco ${i}`);
      s.value = e.secciones ? 'ABCDEF'[x.r] : [...$$('.letras')[n].children].find(li => li.textContent.slice(2) === t.o[x.r]).textContent[0];
      s.onchange();
    }));
    for (const [clave, lista] of Object.entries(almacenExamen.por)) for (const { paso: e } of lista) {
      cuenta[clave] = (cuenta[clave] ?? 0) + 1;
      practicar('x', [e]);
      if (['habla', 'escribe'].includes(e.t)) {
        if (!$('#paso .enunciado').textContent.trim()) malos.push(e.id);
        $('#salir').click(); continue;
      }
      if (e.t === 'transf') { $('#respuesta').value = e.r[0]; $('#respuesta').oninput(); }
      else if (e.preguntas) e.preguntas.forEach((q, i) => pulsar(i, q.o[0]));
      else if (e.t === 'cloze') huecos(e).forEach((h, i) => { $(`[data-h="${i}"]`).value = h; });
      else relacionar(e);
      if ($('#paso').scrollWidth > innerWidth) malos.push(e.id + ' desborda');
      $('#principal').click(); await esperar();
      const texto = $('#aviso')?.textContent ?? '', [, x, y] = texto.match(/(\d+) de (\d+)/) ?? [];
      if (!(texto.startsWith('Correcto') || (x && x === y))) malos.push(`${e.id} ${texto.slice(0, 80)}`);
      $('#salir').click();
    }
    return { malos, cuenta };
  });
  console.log(JSON.stringify(r));
  if (r.malos.length) process.exitCode = 1;
  await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
