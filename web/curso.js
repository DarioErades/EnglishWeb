/* Los ids de los ejercicios (tipo:semana:posición) enlazan con el progreso guardado: añade ejercicios al final de cada lista, no los reordenes. */
const TIPOS_LECCION = ['Gramática y Part 4', 'Listening', 'Use of English', 'Reading', 'Speaking', 'Writing', 'Repaso'];
const LECCIONES = 364;
const INTERVALOS = [1, 2, 4, 8, 16, 35, 90];
const NIVELES = ['A1', 'A2', 'B1', 'B2', 'C1'];
const HABILIDADES = { gramatica: 'Gramática', preposiciones: 'in, on, at y otras', vocabulario: 'Vocabulario', listening: 'Listening', lectura: 'Reading', frases: 'Formar frases', escritura: 'Writing' };

const curso = {
  semanas: [], controles: [], prueba: null, catalogo: {},
  async cargar() {
    const traer = ruta => fetch(ruta).then(r => r.ok ? r.json() : null).catch(() => null);
    const [prueba, datos] = await Promise.all([traer('datos/prueba.json'), traer('datos/curso.json')]);
    this.prueba = prueba;
    if (!datos) return;
    Object.assign(this, datos);
    aprenderPalabras(datos.semanas.flatMap(s => [...s.L.lineas.map(l => l[1]), ...s.R.texto, ...s.v.map(v => v.ej), ...s.f.flatMap(f => expandir(f.r[0])[0])]));
    this.semanas.forEach((s, n) => {
      const alta = (tipo, lista, extra) => lista.forEach((e, i) => { Object.assign(e, { id: `${tipo}:${n}:${i}` }, extra); this.catalogo[e.id] = e; });
      alta('g', s.g, { tema: s.tema }); alta('f', s.f, { t: 'frase', tema: s.tema }); alta('p', s.p, { t: 'op', hab: 'preposiciones', etiqueta: 'Preposiciones', fijas: false, tema: 'preposiciones' });
      alta('t', s.t, { t: 'transf', tema: s.tema }); alta('e', s.e, { t: 'error', tema: s.tema });
      s.v.forEach((v, i) => { v.id = `v:${n}:${i}`; this.catalogo[v.id] = v; });
      s.L.id = 'L:' + n; s.R.id = 'R:' + n;
      if (n >= PRIMERA_EXAMEN) { s.L.parte = nivelUnidad(n) + (n < 21 ? '-l4' : '-l1'); s.t.forEach(t => { t.parte = nivelUnidad(n) + '-u4'; almacenExamen.alta(t, n); }); almacenExamen.alta({ ...s.L, t: 'escucha' }, n); }
      this.altaExamen(s.x, n, n);
    });
    this.controles.forEach((c, b) => this.altaExamen(c.x, 'c' + b, b * 3 + 2));
  },
  altaExamen(x, clave, unidad) {
    if (!x) return;
    const poner = (letra, extra) => { if (x[letra]) { Object.assign(x[letra], extra, { id: `x${letra}:${clave}` }); this.catalogo[x[letra].id] = x[letra]; almacenExamen.alta(x[letra], unidad); } };
    poner('M', { t: 'mc' }); poner('C', { t: 'cloze' }); poner('F', { t: 'cloze', hab: 'vocabulario' }); poner('E', { hab: 'listening' }); poner('R', { hab: 'lectura' });
    poner('S', { t: 'habla' }); poner('W', { t: 'escribe', apoyo: x.W ? `**${x.W.genero}**. En el examen tienes unos ${unidad < 21 ? 40 : 45} minutos, planificación incluida.` : '' });
  },
};
/* Desde esta unidad las lecciones siguen el formato de los exámenes de Cambridge. */
const PRIMERA_EXAMEN = 4;
const situar = indice => {
  const semana = Math.floor(indice / 7), bloque = Math.floor(semana / 4), puesto = semana % 4;
  return { semana, bloque, dia: indice % 7, control: puesto === 3, n: bloque * 3 + Math.min(puesto, 2) };
};
const tituloSemana = semana => { const { control, bloque, n } = situar(semana * 7); return control ? `Control del bloque ${bloque + 1}` : curso.semanas[n].titulo; };
const nivelBloque = b => b < 1 ? 'B1' : b < 7 ? 'B2' : 'C1';

const ESTADO = { inicio: null, base: 0, leccion: 0, temas: {}, habilidades: {} };
const estado = () => almacen.leer('estado', ESTADO);
const tarjetas = () => almacen.leer('tarjetas', { c: {} });
const propias = () => almacen.leer('propias', { c: {} });

const muestra = (lista, n) => barajar(lista).slice(0, n);
const paso = id => {
  if (id.startsWith('yo:')) { const p = propias().c[id]; return p && { t: 'frase', id, es: p.es, r: [p.en], x: p.x, etiqueta: 'De tus propios errores', tema: 'propias' }; }
  const e = curso.catalogo[id];
  return e && id[0] === 'v' ? { t: 'tarjeta', id, es: e.es, en: e.en, ...ocultar(e) } : e;
};
/* Tapa la palabra en su ejemplo y guarda la forma exacta que tapa (looking for), que también vale como respuesta. */
const ocultar = v => {
  const [primera, ...resto] = v.en.replace(/^to /, '').split(' '), raiz = primera.match(/^\w{1,4}/)[0];
  const forma = v.ej.match(new RegExp(`\\b${raiz}[\\w'-]*${resto.map(p => ' ' + p).join('')}\\b`, 'i'))?.[0] ?? v.ej.match(new RegExp(`\\b${raiz}[\\w'-]*`, 'i'))?.[0];
  return { pista: v.ej.replace(forma, '___'), forma };
};
const vencidas = () => { const hoy = fechaISO(); return Object.entries(tarjetas().c).filter(([, [, vence]]) => vence <= hoy).sort((a, b) => a[1][1] < b[1][1] ? -1 : 1).map(([id]) => id); };
const repaso = n => vencidas().map(paso).filter(Boolean).slice(0, n);
const vistasHasta = () => Math.max(1, Math.min(curso.semanas.length, situar(Math.min(estado().leccion, LECCIONES - 1)).n + 1));
const flojosPrueba = () => Object.entries(almacen.leer('prueba').resultado?.temas ?? {}).filter(([t, [ok, n]]) => ok / n <= .5 && !((estado().temas[t]?.[1] ?? 0) >= 4) && !['in-on-at', 'preposiciones'].includes(t)).map(([t]) => t);
const flojos = () => [...Object.entries(estado().temas).filter(([t, [ok, total]]) => total >= 4 && ok / total < .75 && t !== 'preposiciones' && t !== 'propias').sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([t]) => t), ...flojosPrueba()];
const refuerzo = n => {
  const cerca = curso.semanas.slice(0, vistasHasta() + 6), temas = flojos().filter(t => cerca.some(s => s.tema === t)).slice(0, 3), lista = cerca.filter(s => temas.includes(s.tema)).flatMap(s => [...s.g, ...s.f]);
  return muestra(lista, n);
};
const dictados = (lista, n) => muestra(lista.flatMap(s => s.L.lineas).flatMap(([voz, t]) => t.match(/[^.?!]+[.?!]+/g).map(f => [voz, f.trim()])).filter(([, f]) => { const p = f.split(' ').length; return p >= 5 && p <= 13; }), n)
  .map(([voz, en]) => ({ t: 'dictado', voz, en }));

/* El resultado de la prueba decide qué se refuerza a diario; el refuerzo desaparece al consolidar la habilidad. */
const medida = h => almacen.leer('prueba').resultado?.habilidades[h];
const destaca = h => medida(h) >= 3;
const flojea = h => { const [ok, n] = estado().habilidades[h] ?? [0, 0]; return medida(h) < 1.7 && !(n >= 30 && ok / n > .88); };
const reforzar = (dia, n, soltura) => {
  const frases = [0, 3, 0, 2, 2, 0, 3][dia], preps = [4, 0, 2, 0, 0, 3, 0][dia], salida = [];
  if (frases && flojea('frases')) salida.push({ nombre: 'Refuerzo: formar frases', min: frases, pasos: muestra(curso.semanas.slice(Math.max(0, n - 5), Math.max(1, n)).flatMap(s => s.f), frases).map((f, i) => i || soltura ? f : { ...f, t: 'orden' }) });
  if (preps && flojea('preposiciones')) salida.push({ nombre: 'Refuerzo: in, on, at', min: Math.ceil(preps / 2), pasos: muestra(curso.semanas.slice(0, Math.max(9, n)).flatMap(s => s.p), preps) });
  return salida;
};
const componer = indice => {
  const { bloque, dia, control, n } = situar(indice), trio = curso.semanas.slice(bloque * 3, bloque * 3 + 3), s = curso.semanas[n], c = curso.controles[bloque];
  const parte = (nombre, min, pasos) => ({ nombre, min, pasos });
  const preps = (desde, cuantas) => (control ? muestra(trio.flatMap(x => x.p), cuantas) : s.p.slice(desde, desde + cuantas));
  const palabras = desde => s.v.slice(desde, desde + 4).map(v => ({ ...v, t: 'palabra' }));
  const inicio = parte('Repaso para calentar', 3, repaso(dia === 6 ? 12 : 7));
  const x = control ? c.x : s.x, deExamen = !control && n >= PRIMERA_EXAMEN, hay = lista => lista.filter(Boolean), otroTexto = (control ? trio : [s]).map(y => ({ ...y.R, t: 'lectura' }));
  const produce = lista => [...lista].sort((a, b) => (a.t === 'op') - (b.t === 'op'));
  const partes = control && bloque ? [
    () => [parte('Use of English como en el examen', 16, hay([x?.M, { ...c.cloze, t: 'cloze', id: `C:${bloque}`, parte: nivelUnidad(n) + '-u2' }, { ...c.formacion, t: 'cloze', id: `F:${bloque}`, parte: nivelUnidad(n) + '-u3' }, ...muestra(trio.flatMap(y => y.t), 6)]))],
    () => [parte('Listening otra vez, sin ayudas', 6, muestra(trio, 2).map(y => y.x?.E ?? { ...y.L, t: 'escucha' })), parte('Dictado', 5, dictados(trio, 4))],
    () => [parte('Formar frases', 9, muestra(trio.flatMap(y => y.f), 9)), parte('in, on, at', 2, preps(0, 5))],
    () => [parte('Reading: tres textos cortos', 11, otroTexto)],
    () => [parte('Speaking', 9, [...dictados(trio, 2).map(d => ({ ...d, t: 'repite' })), x?.S ?? { t: 'habla', id: `S:c${bloque}`, consigna: c.S }])],
    () => [parte('Writing de examen', 14, [{ t: 'escribe', id: `W:c${bloque}`, consigna: c.W, parte: nivelUnidad(n) + (/^(Ensayo|Simulacro)/.test(c.W) ? '-w1' : '-w2'), apoyo: 'Planifica 2 minutos, escribe 10 y revisa 2.' }])],
    () => [parte('Control del bloque', 14, barajar([...muestra(produce(trio.flatMap(y => y.g)).slice(0, 9), 6), ...muestra(trio.flatMap(y => y.f), 5), ...muestra(trio.flatMap(y => y.p), 3), ...muestra(trio.flatMap(y => y.t), 5), ...muestra(trio.flatMap(y => y.v), 3).map(v => paso(v.id))]))],
  ] : deExamen && x ? [
    () => [parte(s.titulo, 5, [{ ...s.regla, t: 'regla', titulo: s.titulo }, ...produce(s.g).slice(0, 4)]), parte('Transformaciones (Part 4)', 7, s.t), parte('Formar frases', 3, s.f.slice(0, 2))],
    () => [parte('Palabras nuevas', 2, palabras(0)), parte('Listening de examen', 6, hay([x.E, { ...s.L, t: 'escucha' }])), parte('Dictado', 2, dictados([s], 2))],
    () => [parte('Texto con opciones (Part 1)', 4, hay([x.M])), parte('Texto con huecos (Part 2)', 4, hay([x.C])), parte('Formar frases', 4, s.f.slice(2, 6)), parte('Caza el error', 2, s.e)],
    () => [parte('Palabras nuevas', 2, palabras(4)), parte('Reading de examen', 9, [x.R ?? otroTexto[0]])],
    () => [parte('Formación de palabras (Part 3)', 4, hay([x.F])), parte('Escucha y repite', 1, dictados([s], 2).map(d => ({ ...d, t: 'repite' }))), parte('Speaking de examen', 6, [x.S])],
    () => [parte('Writing de examen', 14, [x.W])],
    () => [parte('Mezcla de la unidad', 7, muestra([...produce(s.g).slice(0, 4), ...s.f.slice(2), ...s.t], 9)), parte('Tus puntos flojos', 4, refuerzo(5)), parte('in, on, at', 2, muestra(curso.semanas.slice(0, n + 1).flatMap(y => y.p), 5))],
  ] : control ? [
    () => [parte('Gramática del bloque', 7, muestra(trio.flatMap(x => x.g), 11)), parte('in, on, at', 2, preps(0, 4)), parte('Use of English', 3, [{ ...c.cloze, t: 'cloze', id: `C:${bloque}` }])],
    () => [parte('Listening otra vez, sin ayudas', 5, [{ ...muestra(trio, 1)[0].L, t: 'escucha' }]), parte('Dictado', 6, dictados(trio, 5))],
    () => [parte('Formar frases', 10, [...muestra(trio.flatMap(x => x.f), 2).map(f => ({ ...f, t: 'orden' })), ...muestra(trio.flatMap(x => x.f), 7)])],
    () => [parte('Formación de palabras', 4, [{ ...c.formacion, t: 'cloze', id: `F:${bloque}` }]), parte('Transformaciones', 7, muestra(trio.flatMap(x => x.t), 6))],
    () => [parte('Speaking', 9, [...dictados(trio, 3).map(d => ({ ...d, t: 'repite' })), { t: 'habla', id: `S:c${bloque}`, consigna: c.S }]), parte('in, on, at', 2, preps(0, 4))],
    () => [parte('Writing de examen', 12, [{ t: 'escribe', id: `W:c${bloque}`, consigna: c.W, apoyo: 'Planifica 2 minutos, escribe 9 y revisa 1.' }])],
    () => [parte('Control del bloque', 14, barajar([...muestra(trio.flatMap(x => x.g), 8), ...muestra(trio.flatMap(x => x.f), 4), ...muestra(trio.flatMap(x => x.p), 4), ...muestra(trio.flatMap(x => x.t), 2), ...muestra(trio.flatMap(x => x.v), 4).map(v => paso(v.id))]))],
  ] : [
    () => [parte(s.titulo, 7, [{ ...s.regla, t: 'regla', titulo: s.titulo }, ...s.g]), parte('Formar frases', 3, [{ ...s.f[0], t: 'orden' }, s.f[1], s.f[2]]), parte('in, on, at', 1, preps(0, 1))],
    () => [parte('Palabras nuevas', 2, palabras(0)), parte('Listening', 4, [{ ...s.L, t: 'escucha' }]), destaca('listening') ? parte('Dictado', 2, dictados([s], 2)) : parte('Dictado', 3, dictados([s], 3)), parte('in, on, at', 1, preps(1, 2))],
    () => [parte('Formar frases', 9, [...s.f.slice(3, 5).map(f => ({ ...f, t: 'orden' })), ...s.f.slice(3)]), parte('Caza el error', 2, s.e), parte('in, on, at', 1, preps(3, 1))],
    () => [parte('Palabras nuevas', 2, palabras(4)), parte('Reading', 6, [{ ...s.R, t: 'lectura' }]), parte('Transformaciones', 4, s.t)],
    () => [parte('Escucha y repite', 3, dictados([s], 4).map(d => ({ ...d, t: 'repite' }))), parte('Speaking', 6, [{ t: 'habla', id: 'S:' + n, consigna: s.S }]), parte('in, on, at', 1, muestra(curso.semanas.slice(0, n + 1).flatMap(x => x.p), 4))],
    () => [parte('Writing', 12, [{ t: 'escribe', id: 'W:' + n, consigna: s.W, apoyo: `Intenta usar lo de esta unidad: **${s.titulo}**.` }])],
    () => [parte('Mezcla de la unidad', 6, muestra([...s.g, ...s.f, ...s.t], 8)), parte('Tus puntos flojos', 4, refuerzo(5)), parte('in, on, at', 2, muestra(curso.semanas.slice(0, n + 1).flatMap(x => x.p), 5))],
  ];
  return { titulo: control ? `Control del bloque ${bloque + 1}` : s.titulo, tipo: TIPOS_LECCION[dia], partes: [inicio, ...partes[dia](), ...(control ? [] : reforzar(dia, n, deExamen))].filter(p => p.pasos.length) };
};

/* Sesión a medias: se guarda en cada paso para retomarla tras una recarga o en otro dispositivo. */
const abiertas = {
  guardar(tipo, datos, { cola, registro, ...avance }) {
    const compacto = p => curso.catalogo[p.id] ? { id: p.id, t: p.t, repetida: p.repetida } : p;
    almacen.guardar('abierta-' + tipo, JSON.parse(JSON.stringify({ ...datos, ...avance, pasos: cola.map(compacto), registro: registro.map(({ ok, repetida, parciales }) => ({ ok, repetida, parciales })) })));
  },
  leer(tipo) {
    const a = almacen.leer('abierta-' + tipo);
    if (!a.pasos || (tipo === 'leccion' && a.indice !== estado().leccion)) return null;
    const pasos = a.pasos.map(p => { const base = p.t === 'tarjeta' ? paso(p.id) : curso.catalogo[p.id]; return base ? { ...base, ...p } : p; });
    return pasos.every(p => TIPOS[p.t]) && a.i < pasos.length ? { ...a, pasos } : null;
  },
  quitar(tipo) { if (almacen.leer('abierta-' + tipo).pasos) almacen.guardar('abierta-' + tipo, {}); this.marcar(null); },
  /* Marca de este navegador: distingue una recarga con la sesión en pantalla de haber salido con la ✕. */
  marcar(tipo) { try { if (tipo) localStorage['lineab2-viva'] = JSON.stringify([tipo, Date.now()]); else localStorage.removeItem('lineab2-viva'); } catch {} },
  viva() { try { const [tipo, t] = JSON.parse(localStorage['lineab2-viva']); return Date.now() - t < 72e5 ? tipo : null; } catch { return null; } },
};
const sumarMarca = (mapa, clave, ok, total) => {
  if (!clave) return mapa;
  let [a, b] = mapa[clave] ?? [0, 0];
  a += ok; b += total;
  /* Al pasar de 40 intentos se encoge el historial para que pese más lo reciente. */
  if (b > 40) { a *= .75; b *= .75; }
  return { ...mapa, [clave]: [a, b] };
};
const anotarResultado = r => {
  almacenExamen.anotar(r);
  const hoy = fechaISO(), mazo = tarjetas().c, previa = r.id && mazo[r.id];
  if (r.vista) { if (!previa) almacen.guardar('tarjetas', { c: { ...mazo, [r.id]: [0, sumarDias(hoy, 1), 0] } }); return; }
  if (r.ok === undefined) {
    const nivel = NIVELES.indexOf(r.correccion?.nivel);
    if (r.t === 'escribe' && nivel >= 0) almacen.guardar('estado', { ...estado(), escritura: [...(estado().escritura ?? []), nivel].slice(-5) });
    return;
  }
  if (!r.repetida) {
    const e = estado(), ok = r.parciales ? r.parciales.filter(p => p.ok).length : +r.ok, total = r.parciales?.length ?? 1;
    almacen.guardar('estado', { ...e, temas: sumarMarca(e.temas, r.tema, ok, total), habilidades: sumarMarca(e.habilidades, r.hab, ok, total) });
  }
  if (r.repetida || !r.id || r.parciales || (r.ok && !previa)) return;
  const [caja, , fallos] = previa || [0, hoy, 0], nueva = r.ok ? caja + 1 : 0;
  if (r.ok && previa[1] > hoy) return;
  almacen.guardar('tarjetas', { c: { ...mazo, [r.id]: [nueva, nueva >= INTERVALOS.length ? '9999-12-31' : sumarDias(hoy, INTERVALOS[nueva]), fallos + !r.ok] } });
};
const guardarPropias = errores => {
  const lista = (errores ?? []).filter(e => e.es && e.en).slice(0, 4);
  if (!lista.length) return;
  const nuevas = Object.fromEntries(lista.map((e, i) => [`yo:${Date.now()}:${i}`, { es: String(e.es), en: String(e.en).replace(/[\[\]|]/g, ''), x: String(e.porque ?? '') }]));
  almacen.guardar('propias', { c: { ...propias().c, ...nuevas } });
  almacen.guardar('tarjetas', { c: { ...tarjetas().c, ...Object.fromEntries(Object.keys(nuevas).map(k => [k, [0, sumarDias(fechaISO(), 1), 0]])) } });
};
const guardarTexto = texto => almacen.guardar('texto-' + Date.now(), { ...texto, fecha: fechaISO() });
const sumarTiempo = (segundos, extra = {}) => {
  const hoy = fechaISO(), d = almacen.leer('dias', { d: {} }).d, previo = d[hoy] ?? { s: 0, l: 0 };
  almacen.guardar('dias', { d: { ...d, [hoy]: { s: previo.s + Math.round(segundos), l: previo.l + (extra.leccion ? 1 : 0) } } });
};
/* Nivel de 0 (A1) a 4 (C1): cada banda suma lo dominado, descontado el azar, y pesa menos si la anterior flojea. */
const nivelNumerico = (marcas, azar = .25) => {
  const dominio = ['A2', 'B1', 'B2', 'C1'].map(n => {
    const m = marcas.filter(x => x.nivel === n);
    return m.length ? Math.max(0, (m.filter(x => x.ok).length / m.length - azar) / (1 - azar)) : null;
  });
  let suma = 0, llave = 1;
  dominio.forEach((d, i) => {
    if (d === null) { if (!dominio.slice(i + 1).some(x => x !== null)) return; d = (dominio.slice(i + 1).find(x => x !== null)) > .4 ? 1 : .5; }
    suma += d * llave; llave = Math.min(llave, d >= .6 ? 1 : d);
  });
  return suma;
};
const nombreNivel = n => { const m = Math.round(n * 2) / 2; return m % 1 ? `${NIVELES[m - .5]}/${NIVELES[m + .5]}` : NIVELES[m]; };
const evaluarPrueba = respuestas => {
  const por = {}, temas = {}, pasos = curso.prueba?.partes.flatMap(p => p.pasos) ?? [];
  for (const [i, dada] of respuestas.entries()) {
    const r = dada.t === 'frase' && pasos[i]?.r ? { ...dada, ok: corregir(dada.dada ?? '', pasos[i].r).ok } : dada;
    if (r.t === 'escribe') { const n = NIVELES.indexOf(r.correccion?.nivel); if (n >= 0) por.escritura = n; continue; }
    (por[r.hab] ??= []).push(...(r.parciales ?? [{ ok: r.ok, nivel: r.nivel }]));
    if (r.tema) { const m = temas[r.tema] ??= [0, 0]; m[0] += +r.ok; m[1]++; }
  }
  const habilidades = Object.fromEntries(Object.entries(por).map(([h, m]) => [h, Array.isArray(m) ? nivelNumerico(m, h === 'frases' ? 0 : .25) : m]));
  const pesos = { gramatica: 3, frases: 2, listening: 2, escritura: 2 };
  let suma = 0, peso = 0;
  for (const [h, n] of Object.entries(habilidades)) { const p = pesos[h] ?? 1; suma += n * p; peso += p; }
  const global = suma / peso;
  return { habilidades, temas, global, bloque: global < 1.7 ? 0 : global < 2.2 ? 1 : global < 2.7 ? 3 : 6 };
};
if (typeof module !== 'undefined') module.exports = { curso, componer, evaluarPrueba, nivelNumerico, nombreNivel, situar, anotarResultado };
