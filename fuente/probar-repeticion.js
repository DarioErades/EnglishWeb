/* Recorre el curso entero acertando casi todo y comprueba que nada acertado vuelve a salir. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, '../web', q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(f)]); r.end(fs.readFileSync(f)); }).listen(8127);
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.route(/googleapis/, r => r.abort()); await p.addInitScript(fs.readFileSync(__dirname + '/falso.js', 'utf8'));
  await p.goto('http://localhost:8127/'); await p.click('#directo'); await p.waitForSelector('#empezar');
  for (const conClaude of [false, true]) console.log(conClaude ? 'con Claude' : 'sin Claude', JSON.stringify(await p.evaluate(async conClaude => {
    ['vistos', 'tarjetas', 'examen', 'reserva', 'estado'].forEach(k => delete almacen.docs[k]);
    almacen.subir = () => {}; almacen.escribirLocal = (id, d) => { almacen.docs[id] = d; };
    const prueba = { resultado: { habilidades: { frases: 1, preposiciones: 1, listening: 3 }, temas: {} } }; almacen.docs.prueba = prueba;
    almacen.guardar('estado', { ...ESTADO, inicio: '2026-01-01' });
    let turno = 0; const json = servicios.sample.json;
    servicios.sample.json = async pedido => { turno++; return Array.from({ length: 12 }, (_, i) => pedido.includes('___') ? { q: `Hueco ${turno}-${i} ___ x`, o: ['in', 'on', 'at'], x: '' } : { es: `Frase ${turno}-${i}`, r: ['a'], x: '' }); };
    const bien = {}, malos = [], cortas = []; let total = 0, hoy = '2026-01-01', dia = 0; const Real = Date; window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(hoy + 'T12:00'); } };
    for (let i = 0; i < 364; i++) {
      hoy = sumarDias('2026-01-01', Math.floor(i / 3));
      almacen.guardar('estado', { ...estado(), leccion: i });
      if (conClaude) await rellenarReserva();
      const l = componer(i), pasos = l.partes.flatMap(x => x.pasos); if (pasos.length < 3 && i % 7 !== 5 && i % 7 !== 3) cortas.push([i, pasos.length]);
      for (const e of pasos) {
        if (['regla', 'habla', 'escribe'].includes(e.t)) continue;
        const clave = e.id; total++;
        if (e.t !== 'palabra' && e.t !== 'repite' && bien[clave] !== undefined) malos.push([i, e.t, e.id, bien[clave]]);
        const ok = total % 8 > 0;
        anotarResultado({ id: e.id, t: e.t, tema: e.tema, hab: e.hab, parte: e.parte, ...(e.t === 'palabra' ? { vista: true } : ['mc', 'cloze', 'relaciona', 'escucha', 'lectura'].includes(e.t) ? { parciales: [{ ok: true }], ok: true } : { ok }) });
        if (ok && e.t !== 'palabra' && !(tarjetas().c[e.id] && !superada([e.id, tarjetas().c[e.id]]))) bien[clave] = i;
      }
    }
    window.Date = Real; servicios.sample.json = json;
    return { total, repetidos: malos.length, malos: malos.slice(0, 12), cortas: cortas.slice(0, 40), pedidos: turno, kb: Math.round(JSON.stringify(almacen.docs.vistos).length / 1024) };
  }, conClaude)));
  await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
