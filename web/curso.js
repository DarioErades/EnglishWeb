/* Los ids de los ejercicios (tipo:semana:posición) enlazan con el progreso guardado: añade ejercicios al final de cada lista, no los reordenes. */
const TIPOS_LECCION = ['Gramática y Part 4', 'Listening', 'Use of English', 'Reading', 'Speaking', 'Writing', 'Repaso'];
const LECCIONES = 364;
const INTERVALOS = [1, 4];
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
      alta('f2', s.bf ?? [], { t: 'frase', tema: s.tema }); alta('p2', s.bp ?? [], { t: 'op', hab: 'preposiciones', etiqueta: 'Preposiciones', fijas: false, tema: 'preposiciones' });
      alta('t', s.t, { t: 'transf', tema: s.tema }); alta('e', s.e, { t: 'error', tema: s.tema });
      s.v.forEach((v, i) => { v.id = `v:${n}:${i}`; this.catalogo[v.id] = v; });
      s.L.id = 'L:' + n; s.R.id = 'R:' + n; this.altaDictados(s.L.lineas, n);
      s.L.t = 'escucha'; this.catalogo[s.L.id] = s.L;
      if (n >= PRIMERA_EXAMEN) { s.L.parte = nivelUnidad(n) + (n < 21 ? '-l4' : '-l1'); s.t.forEach(t => { t.parte = nivelUnidad(n) + '-u4'; almacenExamen.alta(t, n); }); almacenExamen.alta({ ...s.L, t: 'escucha' }, n); }
      this.altaExamen(s.x, n, n);
    });
    this.controles.forEach((c, b) => {
      this.altaExamen(c.x, 'c' + b, b * 3 + 2);
      (c.t ?? []).forEach((e, i) => { Object.assign(e, { t: 'transf', id: `t:c${b}:${i}`, parte: nivelUnidad(b * 3 + 2) + '-u4' }); this.catalogo[e.id] = e; });
      if (c.x?.E) this.altaDictados(c.x.E.lineas, 'c' + b);
    });
  },
  dictados: {},
  altaDictados(lineas, clave) {
    this.dictados[clave] = lineas.flatMap(([voz, t]) => t.match(/[^.?!]+[.?!]+/g).map(f => [voz, f.trim()])).filter(([, f]) => { const p = f.split(' ').length; return p >= 5 && p <= 13; })
      .map(([voz, en], i) => (this.catalogo[`d:${clave}:${i}`] = { t: 'dictado', id: `d:${clave}:${i}`, voz, en }));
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

/* Listenings y dictados que se saltan: 1 pendiente, 0 hecho, para que al fusionar dispositivos no revivan. */
const audiosPendientes = () => Object.entries(almacen.leer('audios', { c: {} }).c).filter(([id, v]) => v && curso.catalogo[id]).map(([id]) => id);
const marcarAudio = (id, valor) => almacen.guardar('audios', { c: { ...almacen.leer('audios', { c: {} }).c, [id]: valor } });

/* Lo ya preguntado no vuelve a salir; lo fallado vuelve por las tarjetas de repaso. */
const vistos = () => {
  const d = almacen.leer('vistos', { c: {} }), dejados = almacen.leer('audios', { c: {} }).c, base = d.base ?? estado().leccion;
  return { base, c: d.c, tiene(id) {
    if (d.c[id] || dejados[id] || tarjetas().c[id]) return true;
    if (!base) return false;
    /* Antes de llevar la cuenta, las prácticas ya mezclaban todas las unidades recorridas. */
    const [tipo, unidad] = id.split(':'), { semana, bloque, dia, n } = situar(Math.min(base, LECCIONES - 1)), hechas = n + (dia > 2 || semana % 4 === 3 ? 1 : 0);
    if (tipo === 'C' || tipo === 'F') return +unidad < bloque;
    return /^[gfptedLR]$/.test(tipo) && /^\d+$/.test(unidad) && +unidad < (tipo === 'p' ? Math.max(9, hechas) : hechas);
  } };
};
const anotarVisto = id => { const v = vistos(); if (!v.c[id]) almacen.guardar('vistos', { base: v.base, c: { ...v.c, [id]: 1 } }); };
const sinVer = lista => { const v = vistos(); return lista.filter(e => !v.tiene(e.id)); };

/* Frases que inventa Claude cuando se van gastando las del curso. */
const reserva = () => almacen.leer('reserva', { c: {} }).c;
const deReserva = tipo => Object.entries(reserva()).filter(([, e]) => e.t === tipo).map(([id, e]) => ({ ...e, id }));
const frasesHasta = n => [...curso.semanas.slice(0, n + 1).reverse().flatMap(s => [...s.f, ...(s.bf ?? [])]), ...deReserva('frase')];
const prepsHasta = n => [...curso.semanas.slice(0, n + 1).reverse().flatMap(s => [...s.p, ...(s.bp ?? [])]), ...deReserva('op')];
const nuevas = (lista, n, cerca = 30) => muestra(sinVer(lista).slice(0, Math.max(cerca, n)), n);
const paso = id => {
  if (id.startsWith('yo:')) { const p = propias().c[id]; return p && { t: 'frase', id, es: p.es, r: [p.en], x: p.x, etiqueta: 'De tus propios errores', tema: 'propias' }; }
  const e = curso.catalogo[id] ?? (reserva()[id] && { ...reserva()[id], id });
  return e && id[0] === 'v' ? { t: 'tarjeta', id, es: e.es, en: e.en, ...ocultar(e) } : e;
};
/* Tapa la palabra en su ejemplo y guarda la forma exacta que tapa (looking for), que también vale como respuesta. */
const ocultar = v => {
  const [primera, ...resto] = v.en.replace(/^to /, '').split(' '), raiz = primera.match(/^\w{1,4}/)[0];
  const forma = v.ej.match(new RegExp(`\\b${raiz}[\\w'-]*${resto.map(p => ' ' + p).join('')}\\b`, 'i'))?.[0] ?? v.ej.match(new RegExp(`\\b${raiz}[\\w'-]*`, 'i'))?.[0];
  return { pista: v.ej.replace(forma, '___'), forma };
};
/* Una palabra nueva se pregunta una vez; lo fallado y lo corregido en tus textos, hasta acertarlo dos. */
const superada = ([id, [caja, , fallos]]) => caja >= (fallos || id.startsWith('yo:') ? 2 : 1);
const vencidas = () => { const hoy = fechaISO(), dejados = almacen.leer('audios', { c: {} }).c; return Object.entries(tarjetas().c).filter(c => !superada(c) && c[1][1] <= hoy && !dejados[c[0]]).sort((a, b) => a[1][1] < b[1][1] ? -1 : 1).map(([id]) => id); };
const repaso = n => vencidas().map(paso).filter(Boolean).slice(0, n);
const vistasHasta = () => Math.max(1, Math.min(curso.semanas.length, situar(Math.min(estado().leccion, LECCIONES - 1)).n + 1));
const flojosPrueba = () => Object.entries(almacen.leer('prueba').resultado?.temas ?? {}).filter(([t, [ok, n]]) => ok / n <= .5 && !((estado().temas[t]?.[1] ?? 0) >= 4) && !['in-on-at', 'preposiciones'].includes(t)).map(([t]) => t);
const flojos = () => [...Object.entries(estado().temas).filter(([t, [ok, total]]) => total >= 4 && ok / total < .75 && t !== 'preposiciones' && t !== 'propias').sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([t]) => t), ...flojosPrueba()];
const refuerzo = n => {
  const hasta = vistasHasta(), cerca = curso.semanas.slice(0, hasta + 6), temas = flojos().filter(t => cerca.some(s => s.tema === t)).slice(0, 3);
  /* De las unidades que aún no han llegado solo se toma la reserva, para no destripar sus lecciones. */
  return nuevas(cerca.flatMap((s, i) => temas.includes(s.tema) ? [...(i < hasta ? [...s.g, ...s.f] : []), ...(s.bf ?? [])] : []), n, 99);
};
const dictados = (claves, n) => nuevas(claves.flatMap(k => curso.dictados[k] ?? []), n, 999);

/* El resultado de la prueba decide qué se refuerza a diario; el refuerzo desaparece al consolidar la habilidad. */
const medida = h => almacen.leer('prueba').resultado?.habilidades[h];
const destaca = h => medida(h) >= 3;
const flojea = h => { const [ok, n] = estado().habilidades[h] ?? [0, 0]; return medida(h) < 1.7 && !(n >= 30 && ok / n > .88); };
const reforzar = (dia, n, soltura) => {
  const frases = [0, 2, 0, 2, 1, 0, 1][dia], preps = [3, 0, 0, 0, 0, 3, 0][dia], salida = [];
  if (frases && flojea('frases')) salida.push({ nombre: 'Refuerzo: formar frases', min: frases, pasos: nuevas(frasesHasta(n - 1), frases).map((f, i) => i || soltura ? f : { ...f, t: 'orden' }) });
  if (preps && flojea('preposiciones')) salida.push({ nombre: 'Refuerzo: in, on, at', min: Math.ceil(preps / 2), pasos: nuevas(prepsHasta(n), preps) });
  return salida;
};
const componer = indice => {
  const { bloque, dia, control, n } = situar(indice), trio = curso.semanas.slice(bloque * 3, bloque * 3 + 3), s = curso.semanas[n], c = curso.controles[bloque];
  const parte = (nombre, min, pasos) => ({ nombre, min, pasos });
  const claves = control ? [bloque * 3, bloque * 3 + 1, bloque * 3 + 2] : [n], unidades = control ? trio : [s];
  const palabras = desde => s.v.slice(desde, desde + 4).filter(v => !tarjetas().c[v.id]).map(v => ({ ...v, t: 'palabra' }));
  const inicio = parte('Repaso de lo que fallaste', 3, repaso(dia === 6 ? 12 : 7));
  const x = control ? c.x : s.x, deExamen = !control && n >= PRIMERA_EXAMEN, hay = lista => lista.filter(Boolean);
  const textos = unidades.map(y => ({ ...y.R, t: 'lectura' })), audios = unidades.map(y => ({ ...y.L, t: 'escucha' }));
  /* Si al repetir una lección no queda nada nuevo de ese tipo, se deja lo que había. */
  const oNuevo = lista => { const l = sinVer(lista); return l.length ? l : lista; };
  /* Un ejercicio de examen ya hecho en la página Examen se cambia por otro de la misma parte. */
  const sinHacer = e => e && almacenExamen.hechos()?.[e.id] ? almacenExamen.elegir(e.parte)[0] ?? e : e;
  const produce = lista => [...lista].sort((a, b) => (a.t === 'op') - (b.t === 'op'));
  const frasesUnidad = [...unidades.flatMap(y => [...y.f, ...(y.bf ?? [])])], prepsUnidad = [...unidades.flatMap(y => [...y.p, ...(y.bp ?? [])])];
  const frases = (desde, hasta) => { const propias = sinVer(s.f.slice(desde, hasta)); return [...propias, ...nuevas([...(s.bf ?? []), ...frasesHasta(n - 1)], hasta - desde - propias.length, 10)]; };
  const preps = cuantas => { const propias = nuevas(prepsUnidad, cuantas); return [...propias, ...nuevas(prepsHasta(n).filter(p => !propias.includes(p)), cuantas - propias.length)]; };
  const frasesBloque = cuantas => { const propias = nuevas(frasesUnidad, cuantas); return [...propias, ...nuevas(frasesHasta(n).filter(f => !propias.includes(f)), cuantas - propias.length)]; };
  const pendientesV = lista => muestra(lista.filter(v => { const t = tarjetas().c[v.id]; return !t || !superada([v.id, t]); }), 3).map(v => paso(v.id));
  const repite = d => ({ ...d, t: 'repite' });
  const partes = control && bloque ? [
    () => [parte('Use of English como en el examen', 16, hay([sinHacer(x?.M), { ...c.cloze, t: 'cloze', id: `C:${bloque}`, parte: nivelUnidad(n) + '-u2' }, { ...c.formacion, t: 'cloze', id: `F:${bloque}`, parte: nivelUnidad(n) + '-u3' }, ...oNuevo(c.t ?? [])]))],
    () => [parte('Listening de examen', 6, hay([sinHacer(x?.E), ...sinVer(audios).slice(0, 1)])), parte('Dictado', 5, dictados(['c' + bloque, ...claves], 4))],
    () => [parte('Formar frases', 9, frasesBloque(9)), parte('in, on, at', 2, preps(5))],
    () => [parte('Reading', 11, oNuevo(textos))],
    () => [parte('Speaking', 9, [...dictados(['c' + bloque, ...claves], 2).map(repite), x?.S ?? { t: 'habla', id: `S:c${bloque}`, consigna: c.S }])],
    () => [parte('Writing de examen', 14, [{ t: 'escribe', id: `W:c${bloque}`, consigna: c.W, parte: nivelUnidad(n) + (/^(Ensayo|Simulacro)/.test(c.W) ? '-w1' : '-w2'), apoyo: 'Planifica 2 minutos, escribe 10 y revisa 2.' }])],
    () => [parte('Control del bloque', 14, barajar([...nuevas(produce(trio.flatMap(y => y.g)), 6), ...frasesBloque(7), ...preps(4), ...pendientesV(trio.flatMap(y => y.v))]))],
  ] : deExamen && x ? [
    () => [parte(s.titulo, 5, [{ ...s.regla, t: 'regla', titulo: s.titulo }, ...oNuevo(produce(s.g)).slice(0, 4)]), parte('Transformaciones (Part 4)', 7, oNuevo(s.t)), parte('Formar frases', 3, frases(0, 2))],
    () => [parte('Palabras nuevas', 2, palabras(0)), parte('Listening de examen', 6, hay([sinHacer(x.E), ...(x.E ? sinVer(audios) : audios)])), parte('Dictado', 2, dictados(claves, 2))],
    () => [parte('Texto con opciones (Part 1)', 4, hay([sinHacer(x.M)])), parte('Texto con huecos (Part 2)', 4, hay([sinHacer(x.C)])), parte('Formar frases', 4, frases(2, 6)), parte('Caza el error', 2, sinVer(s.e))],
    () => [parte('Palabras nuevas', 2, palabras(4)), parte('Reading de examen', 9, [sinHacer(x.R) ?? textos[0]])],
    () => [parte('Formación de palabras (Part 3)', 4, hay([sinHacer(x.F)])), parte('Escucha y repite', 1, dictados(claves, 2).map(repite)), parte('Speaking de examen', 6, [x.S])],
    () => [parte('Writing de examen', 14, [x.W])],
    () => [parte('Mezcla de la unidad', 7, barajar([...nuevas(s.g, 4), ...frasesBloque(4)])), parte('Tus puntos flojos', 4, refuerzo(4)), parte('in, on, at', 2, preps(4))],
  ] : control ? [
    () => [parte('Gramática del bloque', 7, [...nuevas(trio.flatMap(x => x.g), 8), ...frasesBloque(3)]), parte('in, on, at', 2, preps(4)), parte('Use of English', 3, [{ ...c.cloze, t: 'cloze', id: `C:${bloque}` }])],
    () => [parte('Listening otra vez, sin ayudas', 5, muestra(audios, 1)), parte('Dictado', 6, dictados(claves, 5))],
    () => [parte('Formar frases', 10, frasesBloque(8))],
    () => [parte('Formación de palabras', 4, [{ ...c.formacion, t: 'cloze', id: `F:${bloque}` }]), parte('Transformaciones', 7, nuevas(trio.flatMap(x => x.t), 6))],
    () => [parte('Speaking', 9, [...dictados(claves, 3).map(repite), { t: 'habla', id: `S:c${bloque}`, consigna: c.S }]), parte('in, on, at', 2, preps(4))],
    () => [parte('Writing de examen', 12, [{ t: 'escribe', id: `W:c${bloque}`, consigna: c.W, apoyo: 'Planifica 2 minutos, escribe 9 y revisa 1.' }])],
    () => [parte('Control del bloque', 14, barajar([...nuevas(trio.flatMap(x => x.g), 8), ...frasesBloque(5), ...preps(4), ...pendientesV(trio.flatMap(x => x.v))]))],
  ] : [
    () => [parte(s.titulo, 7, [{ ...s.regla, t: 'regla', titulo: s.titulo }, ...oNuevo(s.g)]), parte('Formar frases', 3, frases(0, 3).map((f, i) => i ? f : { ...f, t: 'orden' })), parte('in, on, at', 1, preps(1))],
    () => [parte('Palabras nuevas', 2, palabras(0)), parte('Listening', 4, audios), destaca('listening') ? parte('Dictado', 2, dictados(claves, 2)) : parte('Dictado', 3, dictados(claves, 3)), parte('in, on, at', 1, preps(2))],
    () => [parte('Formar frases', 9, frases(3, 8).map((f, i) => i > 1 ? f : { ...f, t: 'orden' })), parte('Caza el error', 2, sinVer(s.e)), parte('in, on, at', 1, preps(1))],
    () => [parte('Palabras nuevas', 2, palabras(4)), parte('Reading', 6, textos), parte('Transformaciones', 4, oNuevo(s.t))],
    () => [parte('Escucha y repite', 3, dictados(claves, 4).map(repite)), parte('Speaking', 6, [{ t: 'habla', id: 'S:' + n, consigna: s.S }]), parte('in, on, at', 1, preps(3))],
    () => [parte('Writing', 12, [{ t: 'escribe', id: 'W:' + n, consigna: s.W, apoyo: `Intenta usar lo de esta unidad: **${s.titulo}**.` }])],
    () => [parte('Mezcla de la unidad', 6, frasesBloque(6)), parte('Tus puntos flojos', 4, refuerzo(5)), parte('in, on, at', 2, preps(4))],
  ];
  const puestos = new Set(), unaVez = p => ({ ...p, pasos: p.pasos.filter(e => !e.id || !puestos.has(e.id) && puestos.add(e.id)) });
  const listas = [inicio, ...partes[dia](), ...(control ? [] : reforzar(dia, n, deExamen))].map(unaVez).filter(p => p.pasos.length);
  /* Sin frases nuevas ni Claude para inventarlas, antes repetir unas pocas que dejar la lección vacía. */
  const pasos = listas.flatMap(p => p.pasos);
  if (pasos.length < 3 && !pasos.some(p => ['lectura', 'relaciona', 'escucha', 'cloze', 'mc', 'habla', 'escribe'].includes(p.t))) listas.push(parte('Frases de la unidad', 8, muestra(frasesUnidad, 8)));
  return { titulo: control ? `Control del bloque ${bloque + 1}` : s.titulo, tipo: TIPOS_LECCION[dia], partes: listas };
};

/* Sesión a medias: se guarda en cada paso para retomarla tras una recarga o en otro dispositivo. */
const abiertas = {
  guardar(tipo, datos, { cola, registro, ...avance }) {
    const compacto = p => curso.catalogo[p.id] ? { id: p.id, t: p.t, repetida: p.repetida } : p;
    almacen.guardar('abierta-' + tipo, JSON.parse(JSON.stringify({ ...datos, ...avance, pasos: cola.map(compacto), registro: registro.map(({ ok, repetida, parciales }) => ({ ok, repetida, parciales })) })));
  },
  leer(tipo) {
    const a = almacen.leer('abierta-' + tipo);
    if (!a.pasos || (tipo === 'practica' && !a.registro?.length && a.pasos.every(p => /^[fp]:/.test(p.id))) || (tipo === 'leccion' && a.indice !== estado().leccion)) return null;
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
  if (r.id && !['palabra', 'regla', 'tarjeta'].includes(r.t)) anotarVisto(r.id);
  if (r.id && r.t !== 'repite' && almacen.leer('audios', { c: {} }).c[r.id]) marcarAudio(r.id, 0);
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
  if (r.repetida || !r.id || r.t === 'repite' || r.parciales || (r.ok && !previa)) return;
  if (r.ok && superada([r.id, previa])) return;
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
