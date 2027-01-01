const vista = $('#vista');
const banda = (clase, html) => `<section class="banda ${clase}"><div>${html}</div></section>`;
const hayCurso = () => curso.semanas.length > 0;
const etiquetaFecha = iso => deISO(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const minutosTotales = () => Math.round(Object.values(almacen.leer('dias', { d: {} }).d).reduce((a, x) => a + x.s, 0) / 60);
const avisoGuardado = () => ({ cuenta: '', cargando: '', local: 'Tu progreso se guarda solo en este navegador.', error: 'El último cambio no se ha podido subir a tu cuenta. Está guardado en este navegador.' })[almacen.estado];

const billete = ({ de, a, porcentaje, tira, datos, pie }) => `<article class="billete"><div class="tira"><span>${tira[0]}</span><span>${tira[1]}</span></div>
  <div class="trayecto"><span>${de}</span><span class="via"><i style="left:${porcentaje}%"></i></span><span>${a}</span></div>
  <dl>${datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="pie">${pie}</div></article>`;

const paginas = {
  hoy() {
    const e = estado(), prueba = almacen.leer('prueba');
    if (!e.inicio) return this.bienvenida(prueba);
    if (e.leccion >= LECCIONES) return vista.innerHTML = banda('campo', '<h1>Has terminado el curso</h1><p>Repite la prueba de nivel y sigue con los simulacros de Examen hasta el día del examen.</p><a class="boton fuerte" href="#prueba">Repetir la prueba</a>');
    const sitio = situar(e.leccion), leccion = componer(e.leccion), hechas = e.leccion - e.base, minutos = leccion.partes.reduce((a, p) => a + p.min, 0);
    const medias = abiertas.leer('leccion'), nivel = nivelBloque(sitio.bloque), examen = sitio.n >= PRIMERA_EXAMEN ? EXAMENES[nivelUnidad(sitio.n)].nombre : nivel, puedeSaltar = !sitio.control && !medias, dejados = audiosPendientes().length;
    vista.innerHTML = banda('campo', `<div class="dos"><div><h1>${esc(leccion.titulo)}</h1>
      <p>Unidad ${sitio.semana + 1} de 52, lección ${sitio.dia + 1} de 7: ${esc(leccion.tipo)}. Haz las que quieras seguidas y déjalo cuando te canses.</p>
      <div class="fila"><button type="button" class="fuerte" id="empezar">${medias ? `Seguir la lección (paso ${medias.i + 1} de ${medias.pasos.length})` : 'Empezar la lección'}</button>${medias ? '<button type="button" id="denuevo">Empezarla de nuevo</button>' : '<button type="button" id="saltar">Saltar esta lección</button>'}</div>
      ${dejados ? `<p style="margin-top:22px">${cuantosAudios(dejados)}.</p><button type="button" id="pendientes">Hacer los pendientes</button>` : ''}
      ${puedeSaltar ? '<p style="margin-top:22px">¿Esta unidad ya te la sabes? Haz 12 preguntas y, si aciertas 10, pasas a la siguiente.</p><button type="button" id="demostrar">Examinarme de la unidad</button>' : ''}</div>
      ${billete({ de: nivelBloque(0), a: 'C1', porcentaje: 100 * e.leccion / LECCIONES, tira: [`Lección ${e.leccion + 1}`, examen], datos: [['Bloque', `${sitio.bloque + 1} de 13`], ['Nivel', nivel], ['Duración', `unos ${minutos} min`]], pie: `<ul>${leccion.partes.map(p => `<li><span>${esc(p.nombre)}</span><span>${p.min} min</span></li>`).join('')}</ul>` })}</div>`)
      + banda('', `<h2>Esta unidad</h2><ul class="semana">${TIPOS_LECCION.map((nombre, i) => `<li class="${i < sitio.dia ? 'hecho' : i === sitio.dia ? 'hoy' : ''}"><b>${i + 1}</b><span class="largo">${nombre}</span><span class="corto">${['Gram.', 'Oír', 'Use of', 'Leer', 'Hablar', 'Escr.', 'Rep.'][i]}</span></li>`).join('')}</ul>`)
      + banda('tono', `<div class="cifras"><div><b>${hechas}</b>${hechas === 1 ? 'lección avanzada' : 'lecciones avanzadas'}</div><div><b>${minutosTotales()}</b>minutos en total</div><div><b>${vencidas().length}</b>repasos pendientes</div><div><b>${LECCIONES - e.leccion}</b>lecciones hasta el final</div></div><p class="nota" style="margin-top:14px">${avisoGuardado()}</p>`);
    $('#empezar').onclick = () => medias ? empezarLeccion(e.leccion, medias) : iniciarLeccion(e.leccion);
    if ($('#pendientes')) $('#pendientes').onclick = hacerPendientes;
    if (medias) $('#denuevo').onclick = () => iniciarLeccion(e.leccion);
    else dosToques($('#saltar'), 'Pulsa otra vez para saltarla', () => avanzarA(e.leccion + 1));
    if (puedeSaltar) $('#demostrar').onclick = () => demostrarUnidad(sitio);
  },
  bienvenida(prueba) {
    const amedias = prueba.avance > 0 && !prueba.resultado;
    vista.innerHTML = banda('campo', `<div class="dos"><div><h1>De A2/B1 a B2, y luego a C1</h1><p>Primero, una prueba de nivel de unos 20 minutos. Mide gramática, in/on/at, vocabulario, listening, reading, frases y writing, y decide en qué parada te subes.</p>
      <div class="fila"><a class="boton fuerte" href="#prueba">${amedias ? 'Seguir con la prueba' : prueba.resultado ? 'Ver mi resultado' : 'Hacer la prueba de nivel'}</a>${hayCurso() ? '<button type="button" id="directo">Empezar sin prueba</button>' : ''}</div><p class="nota" style="margin-top:14px">${avisoGuardado() || 'Si la dejas a medias, se queda guardada.'}</p></div>
      ${billete({ de: 'A2', a: 'C1', porcentaje: 6, tira: ['Billete abierto', 'a tu ritmo'], datos: [['Unidades', '52'], ['Bloques', '13'], ['Trayecto', 'A2 → C1']], pie: `<ul>${TIPOS_LECCION.map((x, i) => `<li><span>Lección ${i + 1}</span><span>${x}</span></li>`).join('')}</ul>` })}</div>`);
    if ($('#directo')) $('#directo').onclick = () => arrancarPlan(0);
  },
  prueba() {
    const p = almacen.leer('prueba'), pasos = curso.prueba?.partes.flatMap(x => x.pasos.map(y => ({ ...y, hab: y.hab ?? x.hab, etiqueta: `${x.nombre}: ${TIPOS[y.t].toLowerCase()}` }))) ?? [];
    if (p.resultado) return this.resultado(p, pasos);
    if (!pasos.length) return vista.innerHTML = banda('campo', '<h1>No se ha podido cargar la prueba</h1><p>Recarga la página para intentarlo otra vez.</p>');
    vista.innerHTML = banda('campo', `<h1>Prueba de nivel</h1><p>Son ${pasos.length} pasos y unos 20 minutos. Ten auriculares a mano para los dos listenings.</p><p>Si no sabes una respuesta, pulsa «No lo sé». Acertar por suerte te colocaría en un nivel demasiado alto.</p><button type="button" class="fuerte" id="ir">${p.avance ? `Seguir en el paso ${p.avance + 1}` : 'Empezar'}</button>`)
      + banda('', `<h2>Qué mide</h2><ul class="cifras">${curso.prueba.partes.map(x => `<li><b>${x.pasos.reduce((a, y) => a + (y.preguntas?.length ?? 1), 0)}</b>${esc(x.nombre)}</li>`).join('')}</ul>`);
    $('#ir').onclick = () => abrirSesion({
      titulo: 'la prueba', pasos, prueba: true, desde: p.avance ?? 0,
      alPaso: (r, avance) => { const q = almacen.leer('prueba'); almacen.guardar('prueba', { ...q, avance, respuestas: [...(q.respuestas ?? []), JSON.parse(JSON.stringify(r))] }); },
      alCerrar: () => { cerrarPrueba(); pintar(); },
      alTerminar: ({ segundos }) => { cerrarPrueba(); sumarTiempo(segundos); pintar(); },
    });
  },
  resultado(p, pasos) {
    const r = p.resultado, fallados = Object.entries(r.temas).filter(([, [ok, n]]) => ok < n).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]), b = estado().inicio ? Math.floor(estado().base / 28) : r.bloque;
    const falta = p.respuestas.every(x => x.t !== 'escribe');
    const texto = p.respuestas.find(x => x.t === 'escribe')?.correccion;
    vista.innerHTML = banda('campo', `<h1>Tu nivel ahora: ${nombreNivel(r.global)}</h1><p>${hayCurso() ? `Tu plan ya está adaptado: empiezas en el bloque ${b + 1} de 13${b ? '. Los anteriores siguen abiertos por si quieres repasarlos' : ', para asentar la base antes de avanzar'}.` : 'Tu plan está casi listo. Este resultado queda guardado y decidirá por dónde empiezas.'}</p>
      <div class="fila"><a class="boton fuerte" href="#hoy">Ir a mi lección</a>${falta ? '<button type="button" id="texto">Hacer el texto que falta</button>' : ''}<button type="button" id="repetir">Repetir la prueba</button></div>${falta ? '<p class="nota" style="margin-top:14px">El nivel es provisional: falta el texto final. Hazlo cuando quieras y se recalcula solo.</p>' : ''}`)
      + banda('tono', `<h2>Así cambia tu plan</h2><ul class="ejemplos">${ajustes(r).map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ul>`)
      + banda('', `<h2>Por habilidad</h2><ul class="barras">${Object.entries(r.habilidades).map(([h, n]) => `<li class="${n < r.global - .4 ? 'flojo' : ''}"><span>${HABILIDADES[h]}</span><span class="pista"><i style="width:${Math.max(4, 25 * n)}%"></i></span><b>${nombreNivel(n)}</b></li>`).join('')}</ul><p class="nota">En naranja, lo que va por debajo de tu media. Es una estimación con pocas preguntas por habilidad, no un certificado.</p>`)
      + banda('tono', `<h2>Lo primero que hay que arreglar</h2>${fallados.length ? `<ul class="ejemplos">${fallados.map(([t, [ok, n]]) => `<li><b>${esc(TEMAS[t] ?? t)}</b><span>${ok} de ${n} bien</span></li>`).join('')}</ul>` : '<p>Ningún fallo por temas.</p>'}`)
      + (texto ? banda('', `<h2>Tu texto, corregido</h2>${pintarCorreccion(texto)}`) : '');
    if (falta) $('#texto').onclick = () => abrirSesion({
      titulo: 'el texto', pasos: pasos.slice(-1), prueba: true, alCerrar: pintar, alTerminar: pintar,
      alPaso: x => { const q = almacen.leer('prueba'); almacen.guardar('prueba', { ...q, avance: pasos.length, respuestas: [...q.respuestas, JSON.parse(JSON.stringify(x))] }); cerrarPrueba(); },
    });
    dosToques($('#repetir'), 'Pulsa otra vez para borrar este resultado', () => { almacen.guardar('prueba', { historial: p.historial }); pintar(); });
  },
  plan() {
    if (!hayCurso()) return vista.innerHTML = banda('campo', '<h1>El plan llega en cuanto termine de escribirlo</h1><p>Mientras tanto puedes hacer la prueba de nivel. Tu resultado decidirá por qué bloque empiezas.</p><a class="boton fuerte" href="#prueba">Ir a la prueba</a>');
    const e = estado(), actual = e.inicio ? situar(Math.min(e.leccion, LECCIONES - 1)) : { bloque: -1, semana: -1 };
    const restantes = LECCIONES - e.leccion, alDia = ritmo();
    vista.innerHTML = banda('campo', `<h1>52 unidades, 13 paradas</h1><p>Cada bloque son tres unidades de temas nuevos y una de control. No hay calendario: avanza todo lo que quieras. ${alDia ? `Al ritmo de tu última semana (${alDia.toLocaleString('es-ES', { maximumFractionDigits: 1 })} lecciones al día) terminas hacia el ${etiquetaFecha(sumarDias(fechaISO(), Math.ceil(restantes / alDia)))}.` : ''}</p>
      <p>Los bloques 2 a 7 trabajan con el formato del B2 First y los bloques 8 a 13 con el del C1 Advanced. Terminar el curso no equivale por sí solo a tener el nivel: Cambridge calcula de 500 a 600 horas para un B2 y de 700 a 800 para un C1, contadas desde cero. Suma series, pódcast y conversación en inglés.</p>`)
      + banda('', `<ol class="ruta">${Array.from({ length: 13 }, (_, b) => `<li class="${b === actual.bloque ? 'aqui' : b < actual.bloque ? 'pasado' : ''}"><details ${b === Math.max(0, actual.bloque) ? 'open' : ''}><summary>Bloque ${b + 1} <span class="nivel">${nivelBloque(b)}</span></summary><p class="nota">${esc(METAS[b])}</p>${[0, 1, 2, 3].map(i => { const w = b * 4 + i; return `<div class="sem"><span>${w === actual.semana ? '<b>' : ''}Unidad ${w + 1}: ${esc(tituloSemana(w))}${w === actual.semana ? '</b>' : ''}</span><button type="button" class="plano" data-w="${w}">Abrir</button></div>`; }).join('')}</details></li>`).join('')}</ol>`)
      + banda('tono', `<h2>Cambiar de parada</h2><p>Si un bloque se te queda corto o largo, muévete.</p><div class="fila"><label for="salto">Continuar desde el bloque</label><select id="salto" style="width:auto">${Array.from({ length: 13 }, (_, b) => `<option value="${b}" ${b === actual.bloque ? 'selected' : ''}>${b + 1} (${nivelBloque(b)})</option>`).join('')}</select><button type="button" id="mover">Mover mi plan</button></div>`);
    $$('[data-w]').forEach(b => b.onclick = () => this.semana(+b.dataset.w));
    $('#mover').onclick = () => arrancarPlan(+$('#salto').value);
  },
  semana(w) {
    const { control, n } = situar(w * 7), s = curso.semanas[n];
    vista.innerHTML = banda('campo', `<a href="#plan" id="atras">Volver al plan</a><h1 style="margin-top:14px">Unidad ${w + 1}: ${esc(tituloSemana(w))}</h1><p>Puedes hacer cualquier lección suelta: cuenta como práctica y no mueve tu plan. O continúa el curso desde aquí.</p><button type="button" id="aqui">Continuar el curso desde esta unidad</button>`)
      + banda('', `<div class="practicas">${TIPOS_LECCION.map((d, i) => `<button type="button" data-d="${i}">${i + 1}. ${d}<small>${esc(componer(w * 7 + i).partes.map(p => p.nombre).filter(x => !/Repaso|Refuerzo/.test(x)).join(', '))}</small></button>`).join('')}</div>`)
      + (control ? '' : banda('tono', `<h2>${esc(s.titulo)}</h2>${s.regla.texto.map(t => `<p>${marcado(t)}</p>`).join('')}<ul class="ejemplos">${s.regla.ejemplos.map(([en, es]) => `<li><b lang="en">${esc(en)}</b><span>${esc(es)}</span></li>`).join('')}</ul><h3 style="margin-top:24px">Vocabulario</h3><ul class="ejemplos">${s.v.map(v => `<li><b lang="en">${esc(v.en)}</b><span>${esc(v.es)}</span></li>`).join('')}</ul>`));
    $('#atras').onclick = ev => { ev.preventDefault(); pintar(); };
    dosToques($('#aqui'), 'Pulsa otra vez para mover tu plan aquí', () => { avanzarA(w * 7); location.hash = '#hoy'; });
    $$('[data-d]').forEach(b => b.onclick = () => { const l = componer(w * 7 + +b.dataset.d); practicar(l.titulo, l.partes.flatMap(p => p.pasos)); });
    scrollTo(0, 0);
  },
  practicar() {
    if (!hayCurso()) return this.plan();
    const oidos = Array.from({ length: vistasHasta() }, (_, i) => i), pendientes = vencidas().length, malos = Object.entries(tarjetas().c).filter(c => c[1][2] > 0 && !superada(c));
    const ia = 'Lo crea Claude al momento, a tu nivel.', medias = abiertas.leer('practica');
    const lista = [
      ...(medias ? [['Seguir donde lo dejaste', `${esc(medias.titulo)}: paso ${medias.i + 1} de ${medias.pasos.length}.`, null, false, () => practicar(medias.titulo, medias.pasos, medias, medias.limite)]] : []),
      ['Repaso pendiente', pendientes ? `${pendientes} ejercicios fallados o palabras nuevas te esperan.` : 'Estás al día.', () => repaso(20), !pendientes],
      ['Sprint in, on, at', '15 huecos nuevos con las preposiciones que más confundes.', () => conNuevas('op', nuevas(prepsHasta(vistasHasta() - 1), 15), 15)],
      ['Will, have to y compañía', 'Futuros, obligación, modales y condicionales.', () => nuevas(curso.semanas.filter(s => ['futuro', 'obligacion', 'modales', 'condicionales'].includes(s.tema)).slice(0, 6).flatMap(s => [...s.g, ...s.f, ...(s.bf ?? [])]), 12, 99)],
      ['Formar frases', '10 frases nuevas del español al inglés.', () => conNuevas('frase', nuevas(frasesHasta(vistasHasta() - 1), 10), 10)],
      ['Dictado', '6 frases de los listenings que ya has oído.', () => dictados(oidos, 6)],
      ['Pronunciación', '6 frases para escuchar y repetir.', () => dictados(oidos, 6).map(d => ({ ...d, t: 'repite' }))],
      ['Listenings pendientes', audiosPendientes().length ? `${cuantosAudios(audiosPendientes().length)}.` : 'No has dejado ninguno.', pasosPendientes, !audiosPendientes().length],
      ['Mis fallos', malos.length ? `${malos.length} ejercicios que se te han resistido.` : 'Todavía no tienes fallos guardados.', () => muestra(malos.map(([id]) => paso(id)).filter(Boolean), 12), !malos.length],
      ['Listening nuevo', ia, () => generar('listening')],
      ['Reading nuevo', ia, () => generar('reading')],
      ['Use of English nuevo', ia, () => generar('huecos')],
      ['Frases a mi medida', 'Claude prepara 8 sobre lo que más fallas.', () => generar('frases')],
      ['Conversación', 'Charla en inglés con Claude, por escrito o hablando.', null, false, () => this.charla('conversacion')],
      ['Simular el speaking', 'Claude hace de examinador: preguntas personales, un tema que debatir y opinión.', null, false, () => this.charla('examen')],
      ['Preguntar una duda', 'Un profesor que te la explica en español.', null, false, () => this.charla('profesor')],
    ].filter(x => servicios.sample || !(x[1] === ia || /Claude|profesor/.test(x[1])));
    vista.innerHTML = banda('campo', '<h1>Practicar</h1><p>Ejercicios sueltos. No mueven tu plan, pero suman al progreso. Las partes del examen, una a una, están en <a href="#examen">Examen</a>.</p><p id="estado" role="status"></p>')
      + banda('', `<div class="practicas">${lista.map(([t, d, , off], i) => `<button type="button" data-i="${i}" ${off ? 'disabled' : ''}>${t}<small>${d}</small></button>`).join('')}</div>`);
    $$('[data-i]').forEach(b => b.onclick = async () => {
      const [titulo, , crear, , ir] = lista[b.dataset.i];
      if (ir) return ir();
      $('#estado').textContent = 'Preparando la práctica…'; $$('[data-i]').forEach(x => x.disabled = true);
      try { const pasos = await crear(); if (location.hash === '#practicar') practicar(titulo, pasos); }
      catch (e) { pintar(); $('#estado').textContent = motivo(e); }
    });
  },
  charla(modo) {
    const hablar = modo !== 'profesor', historia = [], saludo = modo === 'examen' ? "Good morning. My name's Claire. First of all, I'd like to know something about you. Where are you from, and what do you like about living there?" : 'Hi! How was your day? Tell me one thing you did.';
    const reglas = modo === 'examen'
      ? `You are a Cambridge ${nivelActual() === 'C1' ? 'C1 Advanced' : 'B2 First'} speaking examiner. Run the test one question at a time: 3 personal questions (Part 1), then one topic with a central question and five written ideas to discuss with you and a decision to reach (Part 3), then 3 opinion questions on the same topic (Part 4). Keep your turns under 45 words. Do not correct during the test. After the last answer, or if the candidate writes "stop", give feedback in Spanish: marks out of 5 for Grammar and Vocabulary, Discourse Management and Interactive Communication, saying that they are only an estimate, the three most useful corrections and one tip. Do not use markdown.`
      : hablar
      ? `You are a friendly English conversation partner for a Spanish learner, level about ${nivelActual()}. Speak only English adapted to that level, 1 to 3 short sentences, and always end with one question. If the learner's last message has a mistake, first write one line starting with "✎ " with the corrected sentence, then reply. Do not use markdown.`
      : `Eres un profesor de inglés para un alumno español de nivel ${nivelActual()}. Responde en español, claro y breve (máximo 120 palabras), con 2 o 3 ejemplos en inglés traducidos y, si ayuda, el error típico de los españoles. Sin markdown.`;
    vista.innerHTML = banda('campo', `<a href="#practicar" id="atras">Volver a Practicar</a><h1 style="margin-top:14px">${modo === 'examen' ? 'Speaking de examen' : hablar ? 'Conversación' : 'Pregunta una duda'}</h1>${modo === 'examen' ? '<p>Escribe stop cuando quieras terminar y recibir la valoración. La pronunciación no se puede puntuar aquí.</p>' : ''}`)
      + banda('', `<div class="chat" aria-live="polite"><p>${hablar ? saludo : 'Pregúntame lo que quieras: cuándo se usa «will» o «going to», por qué se dice «on Monday»…'}</p></div><form id="envio"><label class="nota" for="mensaje">Tu mensaje</label><textarea id="mensaje" style="min-height:84px" ${hablar ? 'lang="en"' : ''}></textarea><div class="fila" style="margin-top:10px"><button class="fuerte">Enviar</button>${hablar ? '<button type="button" id="mic">● Hablar</button><label class="fila"><input type="checkbox" id="voz" checked style="width:22px;min-height:22px"> Leer en voz alta</label>' : ''}</div></form>`);
    const caja = $('.chat'), campo = $('#mensaje'), envio = $('#envio button'), inicio = Date.now();
    const soltar = hablar ? microfono($('#mic'), t => campo.value = t) : () => {};
    const irse = () => { soltar(); audio.parar(); if (historia.length) sumarTiempo(Math.min(1800, (Date.now() - inicio) / 1000)); alMarchar = null; };
    alMarchar = irse;
    $('#atras').onclick = ev => { ev.preventDefault(); irse(); pintar(); };
    const burbuja = (texto, clase) => { const p = document.createElement('p'); p.textContent = texto; p.className = clase; caja.append(p); p.scrollIntoView({ block: 'nearest' }); return p; };
    if (hablar) historia.push({ role: 'user', content: '(start)' }, { role: 'assistant', content: saludo });
    $('#envio').onsubmit = async ev => {
      ev.preventDefault(); const texto = campo.value.trim(); if (!texto || envio.disabled) return;
      if (servicios.dictado?.active()) servicios.dictado.stop();
      burbuja(texto, 'yo'); campo.value = ''; envio.disabled = true; historia.push({ role: 'user', content: texto });
      const p = burbuja('…', '');
      try {
        const mensajes = historia.slice(modo === 'examen' ? -31 : hablar ? -11 : -9).filter((m, i, a) => i || m.role === 'user'); mensajes[0] = { role: 'user', content: `${reglas}\n\n${mensajes[0].content}` };
        const { text } = await servicios.sample(mensajes, { cache: false, onText: ({ text }) => p.textContent = text });
        p.textContent = text; historia.push({ role: 'assistant', content: text });
        if ($('#voz')?.checked) audio.decir(text.split('\n').filter(l => l && !l.startsWith('✎')).join(' ').slice(0, 1900));
      } catch (e) { historia.pop(); p.textContent = motivo(e); campo.value = texto; }
      envio.disabled = false;
    };
    scrollTo(0, 0);
  },
  examen(nivel) {
    if (!hayCurso()) return this.plan();
    nivel ??= nivelUnidad(situar(Math.min(estado().leccion, LECCIONES - 1)).n);
    const ex = EXAMENES[nivel], marcas = almacen.leer('examen', { p: {} }).p ?? {}, claves = Object.keys(PARTES).filter(k => k.startsWith(nivel)), minutos = nivel === 'b2' ? [35, 45, 25] : [40, 55, 25];
    const mini = [['u', 'Use of English', `Partes 1 a 4, unos ${minutos[0]} minutos.`, minutos[0]], ['r', 'Reading', `Un texto de cada tipo, unos ${minutos[1]} minutos.`, minutos[1]], ['l', 'Listening', `Un ejercicio de cada tipo, unos ${minutos[2]} minutos.`, minutos[2]]];
    vista.innerHTML = banda('campo', `<h1>${ex.nombre}</h1><p>${ex.resumen}</p><div class="fila">${Object.entries(EXAMENES).map(([k, x]) => `<button type="button" class="${k === nivel ? 'fuerte' : ''}" data-nivel="${k}" aria-pressed="${k === nivel}">${x.nombre}</button>`).join('')}</div><p style="margin-top:16px"><a href="${ex.web}" target="_blank" rel="noopener">Formato oficial en la web de Cambridge</a></p><p id="estado" role="status"></p>`)
      + banda('tono', `<h2>Simulacros con reloj</h2><div class="practicas">${mini.map(([c, n, d], i) => `<button type="button" data-mini="${i}">${n}<small>${d}</small></button>`).join('')}</div><p class="nota">El reloj avisa, pero no corta. Los textos son algo más cortos que los oficiales.</p>`)
      + banda('', `<h2>Parte por parte</h2><ul class="partes">${claves.map(k => { const [nombre, formato] = PARTES[k], m = marcas[k], pct = m ? Math.round(100 * m[0] / m[1]) : null, quedan = almacenExamen.quedan(k); return `<li><div><b>${nombre}</b><span>${formato}</span></div><span class="nota">${pct === null ? '' : `${pct} % de aciertos`}</span><button type="button" data-parte="${k}" aria-label="Practicar ${nombre}">${quedan ? 'Practicar' : 'Repetir'}</button></li>`; }).join('')}</ul>`);
    $$('[data-nivel]').forEach(b => b.onclick = () => this.examen(b.dataset.nivel));
    $$('[data-parte]').forEach(b => b.onclick = () => practicar(nombreParte(b.dataset.parte), almacenExamen.elegir(b.dataset.parte, cuantos(b.dataset.parte))));
    $$('[data-mini]').forEach(b => b.onclick = () => { const [clase, nombre, , min] = mini[b.dataset.mini]; practicar(`Simulacro de ${nombre} (${ex.nombre})`, simulacro(nivel, clase), null, min); });
  },
  progreso() {
    const e = estado(), d = almacen.leer('dias', { d: {} }).d, p = almacen.leer('prueba'), hoy = fechaISO(), mazo = Object.entries(tarjetas().c);
    const textos = Object.keys(almacen.docs).filter(k => k.startsWith('texto-')).sort().reverse();
    const barras = (mapa, nombres, minimo) => Object.entries(mapa).filter(([, [, n]]) => n >= minimo).map(([k, [ok, n]]) => [nombres[k] ?? k, Math.round(100 * ok / n)]).sort((a, b) => a[1] - b[1])
      .map(([k, v]) => `<li class="${v < 75 ? 'flojo' : ''}"><span>${esc(k)}</span><span class="pista"><i style="width:${v}%"></i></span><b>${v} %</b></li>`).join('');
    const lunes = (deISO(hoy).getDay() + 6) % 7, habs = barras(e.habilidades, HABILIDADES, 1), temas = barras(e.temas, TEMAS, 4);
    vista.innerHTML = banda('campo', `<h1>Tu progreso</h1><div class="cifras"><div><b>${Math.max(0, e.leccion - e.base)}</b>lecciones avanzadas</div><div><b>${minutosTotales()}</b>minutos</div><div><b>${mazo.filter(([k, c]) => k[0] === 'v' && superada([k, c])).length}</b>palabras aprendidas</div><div><b>${p.resultado ? nombreNivel(p.resultado.global) : '–'}</b>última prueba</div></div>`)
      + banda('', `<h2>Constancia</h2><div class="calor" role="img" aria-label="Días con práctica en las últimas 26 semanas">${Array.from({ length: 175 + lunes + 1 }, (_, i) => { const s = d[sumarDias(hoy, i - 175 - lunes)]?.s ?? 0; return `<i class="${s >= 600 ? 'b' : s > 0 ? 'a' : ''}"></i>`; }).join('')}</div><p class="nota">Cada columna es una semana. Azul fuerte: 10 minutos o más.</p>`)
      + banda('tono', `<div class="dos" style="align-items:start"><div><h2>Aciertos por habilidad</h2>${habs ? `<ul class="barras">${habs}</ul>` : '<p>Aparecerán con tu primera lección.</p>'}</div><div><h2>Aciertos por tema</h2>${temas ? `<ul class="barras">${temas}</ul><p class="nota">Lo naranja vuelve más a menudo en las lecciones de repaso.</p>` : '<p>Hacen falta unos cuantos ejercicios por tema.</p>'}</div></div>`)
      + banda('', `<h2>Pruebas de nivel</h2>${p.historial?.length ? `<ul class="ejemplos">${p.historial.map(h => `<li><b>${nombreNivel(h.global)}</b><span>${etiquetaFecha(h.fecha)}</span></li>`).join('')}</ul>` : '<p>Todavía no has hecho ninguna.</p>'}<p style="margin-top:14px"><a class="boton" href="#prueba">${p.resultado ? 'Ver o repetir la prueba' : 'Hacer la prueba'}</a></p>`)
      + banda('tono', `<h2>Tus textos</h2>${textos.length ? textos.slice(0, 60).map(k => { const t = almacen.docs[k]; return `<details class="ejemplos"><summary style="padding:10px 0;cursor:pointer"><b style="display:inline">${etiquetaFecha(t.fecha)}</b> ${esc(t.consigna)}</summary><div class="texto" style="background:var(--fondo)" lang="en">${esc(t.texto)}</div>${t.correccion ? pintarCorreccion(t.correccion) : ''}</details>`; }).join('') : '<p>Aquí se guardan tus writings y speakings con su corrección.</p>'}`);
    $('.calor').scrollLeft = 1e4;
  },
};

const TEMAS = { presente: 'Presente simple y continuo', pasado: 'Pasados', obligacion: 'Have to, must y should', futuro: 'Will, going to y otros futuros', comparativos: 'Comparativos', preguntas: 'Preguntas', cantidad: 'Artículos y cantidad', perfecto: 'Present perfect', condicionales: 'Condicionales', relativos: 'Frases de relativo', gerundio: 'Gerundio o infinitivo', pasiva: 'Pasiva', modales: 'Modales', indirecto: 'Estilo indirecto', deseos: 'Wish y deseos', inversion: 'Inversión y énfasis', subjuntivo: 'Subjuntivo', participio: 'Frases de participio', conectores: 'Conectores', 'in-on-at': 'In, on, at', preposiciones: 'Preposiciones', phrasal: 'Phrasal verbs', orden: 'Orden de la frase', propias: 'Tus propios errores', matices: 'Matices y registro' };
const METAS = [
  'Frases básicas sin fallos: presentes, preguntas y orden de palabras.', 'Contar el pasado y hablar del futuro con will y going to.', 'Have to, must y should. Comparar y hablar de cantidades.', 'Present perfect, primer y segundo condicional.', 'Unir ideas: relativos, gerundio e infinitivo.', 'Pasiva, estilo indirecto y costumbres pasadas.',
  'Condicional mixto, deducciones y deseos.', 'Contar historias, conectores y phrasal verbs.', 'Formar palabras, futuros avanzados y verbos que cambian de significado.', 'Precisión de B2: have something done, cuantificadores y relativos.', 'Entrada a C1: inversión, participios y subjuntivo.', 'Pasivas de opinión, énfasis y matices de registro.', 'Condicionales sin if, colocaciones y ritmo de examen.'];
let alMarchar = null;
const nivelActual = habilidad => { const e = estado(), p = almacen.leer('prueba').resultado; return e.inicio && hayCurso() ? nivelBloque(situar(Math.min(e.leccion, LECCIONES - 1)).bloque) : p ? nombreNivel(p.habilidades[habilidad] ?? p.global) : 'B1'; };
const dosToques = (boton, aviso, accion) => { const texto = boton.textContent; let armado; boton.onclick = () => { if (armado) return accion(); armado = setTimeout(() => { armado = null; boton.textContent = texto; }, 4000); boton.textContent = aviso; }; };
const activarPlan = bloque => almacen.guardar('estado', { ...estado(), inicio: fechaISO(), base: bloque * 28, leccion: bloque * 28 });
/* Con solo el texto final pendiente ya se puede dar un nivel provisional y arrancar el plan. */
const cerrarPrueba = () => {
  const q = almacen.leer('prueba'), total = curso.prueba?.partes.flatMap(x => x.pasos).length;
  if (!total || (q.respuestas?.length ?? 0) < total - 1) return;
  const resultado = { ...evaluarPrueba(q.respuestas), fecha: q.resultado?.fecha ?? fechaISO() }, previos = q.resultado ? q.historial.slice(0, -1) : q.historial ?? [];
  if (JSON.stringify(resultado) === JSON.stringify(q.resultado)) return;
  almacen.guardar('prueba', { ...q, resultado, historial: [...previos, { fecha: resultado.fecha, global: resultado.global }] });
  if (estado().inicio || !hayCurso()) return;
  activarPlan(resultado.bloque);
  if (resultado.bloque && flojea('vocabulario')) {
    const saltadas = curso.semanas.slice((resultado.bloque - 1) * 3, resultado.bloque * 3).flatMap(s => s.v);
    almacen.guardar('tarjetas', { c: { ...Object.fromEntries(saltadas.map((v, i) => [v.id, [0, sumarDias(fechaISO(), 1 + Math.floor(i / 4)), 0]])), ...tarjetas().c } });
  }
};
const ajustes = r => {
  const h = r.habilidades, lista = [];
  if (h.frases < 1.7) lista.push(['Más formar frases', 'Refuerzo de 2 o 3 frases en cuatro lecciones de cada unidad.']);
  if (h.preposiciones < 1.7) lista.push(['in, on y at casi a diario', 'Tandas extra en gramática, frases y writing, empezando por las básicas.']);
  if (h.vocabulario < 1.7) lista.push(['Vocabulario desde la base', r.bloque ? 'Las 24 palabras del bloque que te saltas entran en tus repasos poco a poco.' : 'Ocho palabras nuevas por unidad, con repaso espaciado.']);
  if (h.listening >= 3) lista.push(['Listening más exigente', 'Los audios suenan un 10 % más rápidos y hay menos dictado, para dejar sitio a lo que te cuesta.']);
  const temas = Object.entries(r.temas).filter(([t, [ok, n]]) => ok / n <= .5 && !['in-on-at', 'preposiciones'].includes(t)).map(([t]) => TEMAS[t]);
  if (temas.length) lista.push(['Temas vigilados', `${esc(temas.join(', '))}. Vuelven en la lección de repaso cuando su unidad esté cerca.`]);
  return lista.length ? lista : [['Plan equilibrado', 'No hay ninguna habilidad muy por debajo del resto.']];
};
const avanzarA = leccion => { abiertas.quitar('leccion'); const e = estado(); almacen.guardar('estado', { ...e, leccion, ...(leccion < e.leccion ? { base: leccion } : {}) }); pintar(); };
/* Media de lecciones diarias en los últimos siete días naturales. */
const ritmo = () => { const d = almacen.leer('dias', { d: {} }).d, hoy = fechaISO(), dias = Math.min(7, diasEntre(estado().inicio ?? hoy, hoy) + 1); return Array.from({ length: dias }, (_, i) => d[sumarDias(hoy, -i)]?.l ?? 0).reduce((a, x) => a + x, 0) / dias; };
const demostrarUnidad = ({ semana, n }) => {
  const s = curso.semanas[n], otros = [...nuevas(s.t, 4), ...nuevas([...s.f, ...(s.bf ?? [])], 4)];
  const delTema = [...barajar(sinVer(s.g)), ...sinVer(s.bf ?? []), ...barajar(s.g)].filter((e, i, l) => l.indexOf(e) === i && !otros.includes(e));
  const pasos = [...otros, ...delTema.slice(0, 12 - otros.length)];
  let bien = 0;
  abrirSesion({
    titulo: 'el examen de la unidad', pasos: barajar(pasos).map(x => ({ ...x, repetida: false })), alPaso: r => { anotarResultado(r); if (!r.repetida && r.ok) bien++; },
    alCerrar: ({ registro, segundos }) => { if (registro.length) sumarTiempo(segundos); pintar(); },
    alTerminar: ({ segundos }) => {
      sumarTiempo(segundos);
      const pasa = bien >= Math.ceil(pasos.length * .8);
      if (pasa) avanzarA((semana + 1) * 7);
      vista.innerHTML = banda('campo', `<h1>${pasa ? 'Unidad superada' : 'Todavía no'}</h1><p>${bien} de ${pasos.length} a la primera. ${pasa ? `Pasas a la unidad ${semana + 2}. Las palabras y textos que te saltas siguen en Plan y en Examen.` : 'Sigue con las lecciones: los fallos ya están en tus repasos.'}</p><button type="button" class="fuerte" id="fin">Seguir</button>`);
      $('#fin').onclick = pintar; scrollTo(0, 0);
    },
  });
};
const arrancarPlan = bloque => {
  activarPlan(bloque);
  if (location.hash === '#hoy') pintar(); else location.hash = '#hoy';
};
const resumen = (registro, segundos) => {
  const notas = registro.filter(r => r.ok !== undefined && !r.repetida), ok = notas.reduce((a, r) => a + (r.parciales ? r.parciales.filter(p => p.ok).length : +r.ok), 0), total = notas.reduce((a, r) => a + (r.parciales?.length ?? 1), 0);
  return { ok, total, texto: `${total ? `${ok} de ${total} a la primera, en` : 'En'} ${Math.max(1, Math.round(segundos / 60))} min.` };
};
const cuantosAudios = n => n === 1 ? 'Tienes 1 listening pendiente' : `Tienes ${n} listenings pendientes`;
const pasosPendientes = () => audiosPendientes().map(id => curso.catalogo[id]);
const hacerPendientes = () => practicar('Listenings pendientes', pasosPendientes());
const iniciarLeccion = indice => {
  const pasos = pasosPendientes();
  if (!pasos.length) return empezarLeccion(indice);
  vista.innerHTML = banda('campo', `<h1>${cuantosAudios(pasos.length)}</h1><ul class="dejados">${pasos.map(e => `<li>${e.t === 'dictado' ? 'Dictado de una frase' : `<span lang="en">${esc(e.titulo)}</span>`}</li>`).join('')}</ul><div class="fila"><button type="button" class="fuerte" id="pendientes">Hacerlos ahora</button><button type="button" id="fin">Empezar la lección ${indice + 1}</button></div>`);
  $('#pendientes').onclick = hacerPendientes;
  $('#fin').onclick = () => empezarLeccion(indice);
  scrollTo(0, 0);
};
const empezarLeccion = (indice, previa) => {
  rellenarReserva();
  const { control, dia, bloque } = situar(indice);
  abrirSesion({
    titulo: 'la lección', pasos: previa?.pasos ?? componer(indice).partes.flatMap(p => p.pasos.map(x => ({ ...x }))), previa, alPaso: anotarResultado, alDejar: id => marcarAudio(id, 1),
    alAvanzar: foto => { abiertas.guardar('leccion', { indice }, foto); abiertas.marcar('leccion'); },
    alCerrar: ({ registro, segundos }) => { abiertas.marcar(null); if (registro.length) sumarTiempo(segundos); pintar(); },
    alTerminar: ({ registro, segundos, total }) => {
      abiertas.quitar('leccion');
      const e = estado(), r = resumen(registro, total);
      almacen.guardar('estado', { ...e, leccion: Math.max(e.leccion, indice + 1), ...(control && dia === 6 ? { controles: { ...e.controles, [bloque]: [r.ok, r.total] } } : {}) });
      sumarTiempo(segundos, { leccion: true });
      const pct = r.total ? r.ok / r.total : 1;
      vista.innerHTML = banda('campo', `<h1>Lección ${indice + 1} completada</h1><p>${r.texto}</p>${control && dia === 6 ? `<p>${pct >= .7 ? 'Bloque superado. Puedes pasar al siguiente.' : 'Por debajo del 70 %. Antes de seguir, dedica un par de ratos a Mis fallos y a las unidades de este bloque.'}</p>` : ''}<div class="fila">${indice + 1 < LECCIONES ? `<button type="button" class="fuerte" id="siguiente">Siguiente: ${esc(componer(indice + 1).tipo)}</button>` : ''}<a class="boton" style="color:#fff;border-color:#fff;background:none" href="#hoy" id="fin">Dejarlo por ahora</a></div>`);
      if ($('#siguiente')) $('#siguiente').onclick = () => iniciarLeccion(estado().leccion);
      $('#fin').onclick = ev => { ev.preventDefault(); location.hash === '#hoy' ? pintar() : location.hash = '#hoy'; };
      scrollTo(0, 0);
    },
  });
};
const practicar = (titulo, pasos, previa, limite) => {
  const cerrar = ({ registro, segundos, total }) => { abiertas.marcar(null); if (registro.length) sumarTiempo(segundos); pintar(); const r = resumen(registro, total); if ($('#estado') && registro.length) $('#estado').textContent = `${titulo}: ${r.texto}`; };
  if (!pasos.length) { pintar(); if ($('#estado')) $('#estado').textContent = 'No hay ejercicios para esta práctica todavía.'; return; }
  abrirSesion({
    titulo, pasos: pasos.map(x => ({ ...x })), previa, limite, alPaso: anotarResultado, alDejar: id => marcarAudio(id, 1), alCerrar: cerrar,
    alAvanzar: foto => { abiertas.guardar('practica', { titulo, limite: limite ?? null }, foto); abiertas.marcar('practica'); },
    alTerminar: x => { abiertas.quitar('practica'); cerrar(x); },
  });
};
/* Claude rellena la reserva con frases distintas de las que ya han salido. */
const inventar = async tipo => {
  const n = vistasHasta() - 1, nivel = nivelUnidad(n) === 'c1' ? 'C1' : 'B2', previas = tipo === 'frase' ? frasesHasta(n).map(f => f.es) : prepsHasta(n).map(p => p.q), ambientes = muestra(['un taller', 'un hospital', 'la universidad', 'un viaje en barco', 'una granja', 'un rodaje', 'un laboratorio', 'una mudanza', 'un juicio', 'un restaurante', 'una boda', 'un equipo deportivo', 'una empresa pequeña', 'una avería', 'un museo', 'una herencia', 'animales', 'tecnología', 'dinero', 'música', 'vecinos', 'ciencia', 'historia', 'emociones'], 6).join(', ');
  const evita = `No repitas ni imites estas: ${JSON.stringify(muestra(previas, 60))}.`;
  const pedido = tipo === 'frase'
    ? `Inventa 12 frases en español para traducir al inglés, nivel ${nivel}, para un alumno que prepara el ${nivel === 'C1' ? 'C1 Advanced' : 'B2 First'}. Repártelas entre estos temas: ${muestra(curso.semanas.slice(Math.max(0, n - 5), n + 1).map(s => s.titulo), 4).join('; ')}. Sitúalas en ambientes distintos: ${ambientes}. Cada una con su propia situación y verbo, de 6 a 14 palabras, español de España y sin ambigüedad. ${evita} Responde solo JSON [{"es":"frase","r":["traducción principal en inglés británico","otra traducción válida","otra si existe"],"x":"explicación breve en español"}].`
    : `Inventa 12 frases en inglés británico, nivel ${nivel}, con un hueco de preposición escrito ___ para un alumno español. La mitad con in, on o at, y el resto con preposiciones que dependen de un verbo, un adjetivo o un nombre. Ambientes: ${ambientes}. Solo una de las tres opciones puede ser correcta. ${evita} Responde solo JSON [{"q":"frase con ___","o":["la correcta SIEMPRE primero","incorrecta","incorrecta"],"x":"explicación breve en español"}].`;
  const r = await servicios.sample.json(pedido, { cache: false }), limpio = x => String(x).replace(/[\[\]|]/g, ''), yaEsta = new Set(previas);
  const buenas = (Array.isArray(r) ? r : []).filter(e => tipo === 'frase' ? e.es && Array.isArray(e.r) && e.r.length && !yaEsta.has(e.es) : e.q?.split('___').length === 2 && Array.isArray(e.o) && new Set(e.o).size === 3 && !yaEsta.has(e.q));
  const nuevasIa = Object.fromEntries(buenas.map((e, i) => [`ia:${Date.now()}:${i}`, tipo === 'frase' ? { t: 'frase', es: String(e.es), r: e.r.map(limpio), x: limpio(e.x ?? '') } : { t: 'op', q: String(e.q), o: e.o.map(String), x: limpio(e.x ?? ''), hab: 'preposiciones', etiqueta: 'Preposiciones', tema: 'preposiciones' }]));
  const v = vistos().c, mazo = tarjetas().c, vivas = Object.entries(reserva()).filter(([id]) => !v[id] || mazo[id] && !superada([id, mazo[id]]));
  almacen.guardar('reserva', { c: { ...Object.fromEntries(vivas), ...nuevasIa } });
  return paraPasos(nuevasIa);
};
const paraPasos = mapa => Object.entries(mapa).map(([id, e]) => ({ ...e, id }));
const conNuevas = async (tipo, lista, n) => lista.length >= n || !servicios.sample ? lista : [...lista, ...(await inventar(tipo).catch(e => { if (lista.length) return []; throw e; }))].slice(0, n);
let inventando = false;
const rellenarReserva = async () => {
  if (inventando || !servicios.sample || !hayCurso()) return;
  inventando = true;
  const n = vistasHasta() - 1;
  try {
    if (sinVer(frasesHasta(n)).length < 25) await inventar('frase');
    if (sinVer(prepsHasta(n)).length < 15) await inventar('op');
  } catch {}
  inventando = false;
};
const generar = async tipo => {
  const nivel = nivelActual({ listening: 'listening', reading: 'lectura' }[tipo]), asuntos = ['viajes', 'deporte', 'tecnología', 'trabajo', 'ciencia', 'comida', 'ciudades', 'cine', 'medio ambiente', 'psicología', 'historia', 'dinero', 'estudios', 'salud'], asunto = muestra(asuntos, 1)[0];
  const examen = nivel === 'C1' ? 'C1 Advanced' : 'B2 First';
  const preguntas = `"preguntas":[5 objetos {"q":"pregunta en inglés al estilo del ${examen} (detalle, opinión, intención)","o":["la correcta SIEMPRE primero","incorrecta plausible","incorrecta plausible"${tipo === 'reading' ? ',"incorrecta plausible"' : ''}]}]`;
  const pedidos = {
    listening: `Crea un listening de inglés nivel ${nivel} sobre ${asunto}: diálogo natural entre A y B de 10 a 12 intervenciones cortas, con contracciones y expresiones reales. Responde solo JSON {"titulo":"en inglés","lineas":[["A","texto"],["B","texto"]],${preguntas}}. Las preguntas no deben poder contestarse sin escuchar.`,
    reading: `Escribe un texto de inglés nivel ${nivel} sobre ${asunto}, de unas 350 palabras en 4 párrafos, al estilo del Reading Part 5 del ${examen}, interesante y con datos que no sean dudosos. Responde solo JSON {"titulo":"en inglés","texto":["párrafo 1","párrafo 2","párrafo 3","párrafo 4"],${preguntas}}.`,
    huecos: `Crea un open cloze original como el Use of English Part 2 del ${examen} sobre ${asunto}: texto de unas 150 palabras en inglés británico con exactamente 8 huecos de una sola palabra gramatical (preposiciones, auxiliares, relativos, conectores). Escribe cada hueco como {respuesta} o {respuesta/alternativa} con todas las palabras válidas. Responde solo JSON {"titulo":"en inglés","texto":"texto con los 8 huecos"}.`,
    frases: `Crea 8 frases en español para traducir al inglés, para un alumno de nivel ${nivel}. Practica sobre todo: ${(flojos().map(t => TEMAS[t] ?? t).slice(0, 3).join('; ')) || 'will y going to; have to, must y should; preposiciones in, on, at'}. Frases cotidianas de 6 a 14 palabras, sin ambigüedad. Responde solo JSON [{"es":"frase","r":["traducción principal","otra traducción válida si existe"],"x":"explicación breve en español"}].`,
  };
  const r = await servicios.sample.json(pedidos[tipo], { cache: false });
  const limpias = p => p.filter(q => q.q && Array.isArray(q.o) && q.o.length > 1);
  if (tipo === 'frases') return r.filter(f => f.es && f.r?.length).map(f => ({ t: 'frase', es: f.es, x: f.x, r: f.r.map(x => String(x).replace(/[\[\]|]/g, '')) }));
  if (tipo === 'huecos') { if (!/\{[^}:]+\}/.test(r.texto)) throw new Error('sin huecos'); return [{ t: 'cloze', titulo: r.titulo, texto: r.texto, parte: (nivel === 'C1' ? 'c1' : 'b2') + '-u2' }]; }
  return [tipo === 'listening' ? { t: 'escucha', titulo: r.titulo, lineas: r.lineas, preguntas: limpias(r.preguntas) } : { t: 'lectura', titulo: r.titulo, texto: r.texto, preguntas: limpias(r.preguntas) }];
};

const pintar = () => {
  if (!$('#sesion').hidden) return;
  alMarchar?.();
  const nombre = location.hash.slice(1), pagina = ['hoy', 'plan', 'examen', 'practicar', 'progreso', 'prueba'].includes(nombre) ? nombre : 'hoy';
  $$('#menu a').forEach(a => a.hash === '#' + pagina ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  paginas[pagina]();
};
addEventListener('hashchange', () => { pintar(); scrollTo(0, 0); });
Promise.all([almacen.iniciar(), curso.cargar()]).then(() => {
  if (almacen.estado === 'cuenta' || !window.claude) cerrarPrueba();
  pintar();
  const tipo = abiertas.viva(), medias = hayCurso() && tipo && abiertas.leer(tipo);
  if (medias) tipo === 'leccion' ? empezarLeccion(medias.indice, medias) : practicar(medias.titulo, medias.pasos, medias, medias.limite);
  almacen.escuchas.push(() => { if (['', '#hoy'].includes(location.hash) && $('#sesion').hidden && !$('#fin')) pintar(); });
});
