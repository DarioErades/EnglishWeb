const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), comprobar = require('assert');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, '../web', q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(f)]); r.end(fs.readFileSync(f)); }).listen(8125);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 800 } }), url = 'http://localhost:8125/#hoy';
  p.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; });
  await p.route(/googleapis/, r => r.abort()); await p.addInitScript(fs.readFileSync(__dirname + '/falso.js', 'utf8'));
  await p.goto(url); await p.click('#directo'); await p.click('#empezar');
  const puesto = () => p.innerText('#puesto'), enunciado = () => p.innerText('#paso .enunciado');
  const fallar = async () => {
    if (await p.locator('.opciones').count()) await p.locator('.opciones button').first().click();
    else if (await p.locator('#respuesta').count()) await p.fill('#respuesta', 'zzz');
    await p.click('#principal');
    if (await p.locator('#aviso').isVisible()) await p.click('#principal');
  };
  for (let n = 0; n < 6; n++) await fallar();
  const antes = [await puesto(), await enunciado()], guardado = () => p.evaluate(() => { const a = almacen.leer('abierta-leccion'); return [a.i, a.registro.length, a.repetidos, JSON.stringify(a.pasos)]; }), foto = await guardado();
  await p.reload(); await p.waitForSelector('#puesto'); comprobar.deepEqual([await puesto(), await enunciado()], antes); comprobar.deepEqual(await guardado(), foto);
  console.log('recarga: sigue en', antes[0]);
  await fallar(); await p.click('#salir'); const boton = await p.innerText('#empezar'); console.log(boton); comprobar.match(boton, /Seguir/); await p.screenshot({ path: '/tmp/recarga.png' });
  await p.waitForTimeout(1000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('lineab2')) localStorage.removeItem(k); });
  await p.reload(); await p.waitForSelector('#empezar'); comprobar.equal(await p.innerText('#empezar'), boton); console.log('otro dispositivo: mismo paso');
  await p.click('#empezar'); let n = 0;
  while (await p.locator('#sesion').isVisible() && n++ < 60) {
    if (await p.locator('.banco').count()) while (await p.locator('.banco button').count()) await p.locator('.banco button').first().click();
    await fallar();
  }
  console.log(await p.innerText('h1'), await p.evaluate(() => [estado().leccion, abiertas.leer('leccion')])); comprobar.equal(await p.evaluate(() => estado().leccion), 1);
  await p.reload(); await p.waitForSelector('#empezar'); comprobar.equal(await p.locator('#sesion').isVisible(), false);
  comprobar.deepEqual(await p.evaluate(() => { const malos = []; for (let i = 0; i < 364; i++) { almacen.guardar('estado', { ...estado(), leccion: i }); const cola = componer(i).partes.flatMap(x => x.pasos); abiertas.guardar('leccion', { indice: i }, { cola, i: 0, registro: [] }); const v = abiertas.leer('leccion'); if (!v || v.pasos.some((x, k) => x.t !== cola[k].t || (x.q ?? x.es ?? x.titulo) !== (cola[k].q ?? cola[k].es ?? cola[k].titulo))) malos.push(i); } return malos; }), []);
  console.log('las 364 lecciones se retoman');
  await p.evaluate(() => { abiertas.quitar('leccion'); practicar('Texto', [{ t: 'escribe', id: 'W:0', consigna: 'Escribe' }, curso.catalogo['g:0:0']]); });
  const texto = 'I went to the beach with my friends and it was a very nice day because of the sun';
  await p.fill('textarea', texto); await p.reload(); await p.waitForSelector('textarea'); comprobar.equal(await p.inputValue('textarea'), texto);
  await p.click('#principal'); await p.waitForSelector('.correccion'); await p.reload(); await p.waitForSelector('.correccion'); await p.click('#principal'); comprobar.equal(await puesto(), '2/2');
  await p.click('#salir'); await p.goto('http://localhost:8125/#practicar'); await p.click('text=Seguir donde lo dejaste'); comprobar.equal(await puesto(), '2/2');
  console.log('texto y corrección conservados; textos guardados:', await p.evaluate(() => Object.keys(almacen.docs).filter(k => k.startsWith('texto-')).length));
  await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
