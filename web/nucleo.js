const $ = (selector, raiz = document) => raiz.querySelector(selector);
const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];
const esc = texto => String(texto ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const marcado = texto => esc(texto).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<em lang="en">$1</em>');
const conHueco = texto => esc(texto).replace(/_{3}/g, '<span class="hueco" aria-label="hueco"></span>');
const barajar = lista => {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copia[i], copia[j]] = [copia[j], copia[i]]; }
  return copia;
};
const fechaISO = (fecha = new Date()) => `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
const deISO = iso => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (iso, dias) => { const f = deISO(iso); f.setDate(f.getDate() + dias); return fechaISO(f); };
const diasEntre = (desde, hasta) => Math.round((deISO(hasta) - deISO(desde)) / 864e5);

const capacidad = nombre => window.claude?.use ? window.claude.use(nombre).catch(() => null) : Promise.resolve(null);
const servicios = { sample: null, dictado: null, tts: null };
capacidad('sample').then(s => servicios.sample = s);
capacidad('dictation').then(d => servicios.dictado = d);
capacidad('tts').then(t => servicios.tts = t);

/* Progreso: copia local inmediata y copia en la cuenta cuando la base de datos confirma la lectura. */
const esObjeto = x => x && typeof x === 'object' && !Array.isArray(x);
const fusionar = (base, nuevo) => {
  const salida = { ...base };
  for (const [k, v] of Object.entries(nuevo)) salida[k] = esObjeto(v) && esObjeto(base[k]) ? fusionar(base[k], v) : v;
  /* Si se cambió de parada, manda lo más reciente; si no, la lección más avanzada. */
  if ('leccion' in base && 'leccion' in nuevo && base.inicio === nuevo.inicio && base.base === nuevo.base) salida.leccion = Math.max(base.leccion, nuevo.leccion);
  return salida;
};
/* Estos documentos valen enteros: mezclar dos versiones reviviría lo que ya se cerró. */
const seMezcla = id => id !== 'prueba' && !id.startsWith('abierta-');
const almacen = {
  docs: {}, coleccion: null, confirmado: false, estado: 'cargando', escuchas: [], colas: {},
  iniciar() {
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('lineab2:')) this.docs[k.slice(8)] = JSON.parse(localStorage[k]);
    } catch {}
    return new Promise(listo => {
      const reloj = setTimeout(() => { this.cambiar('local'); listo(); }, 10000);
      const fin = estado => { clearTimeout(reloj); this.cambiar(estado); listo(); };
      Promise.all([capacidad('db'), capacidad('user')]).then(async ([bd, usuario]) => {
        const id = await usuario?.id();
        if (!bd || !id) return fin('local');
        this.coleccion = bd.collection('data/users/' + id);
        this.coleccion.onSnapshot(foto => {
          if (foto.metadata.fromCache) return;
          const primera = !this.confirmado;
          this.confirmado = true;
          const remotos = new Set();
          for (const doc of foto.docs) {
            remotos.add(doc.id);
            const remoto = doc.data(), local = this.docs[doc.id];
            if (!local || remoto.t > local.t) this.escribirLocal(doc.id, primera && local && seMezcla(doc.id) ? fusionar(local, remoto) : structuredClone(remoto));
            else if (primera && local.t > remoto.t) { if (seMezcla(doc.id)) this.escribirLocal(doc.id, fusionar(remoto, local)); this.subir(doc.id); }
          }
          if (primera) Object.keys(this.docs).filter(d => !remotos.has(d)).forEach(d => this.subir(d));
          fin('cuenta');
        }, () => { this.coleccion = null; fin('local'); });
      }).catch(() => fin('local'));
    });
  },
  cambiar(estado) { this.estado = estado; this.escuchas.forEach(f => f()); },
  leer(id, inicial = {}) { return this.docs[id] ?? structuredClone(inicial); },
  escribirLocal(id, datos) { this.docs[id] = datos; try { localStorage['lineab2:' + id] = JSON.stringify(datos); } catch {} },
  guardar(id, datos) { this.escribirLocal(id, { ...datos, t: Date.now() }); if (this.confirmado) this.subir(id); },
  subir(id) {
    if (!this.coleccion) return;
    const cola = this.colas[id] ??= { ocupada: false, pendiente: false };
    if (cola.ocupada) { cola.pendiente = true; return; }
    cola.ocupada = true;
    const enviar = intento => this.coleccion.doc(id).set(this.docs[id])
      .catch(() => intento ? new Promise(r => setTimeout(r, 1500)).then(() => enviar(0)) : this.cambiar('error'));
    setTimeout(() => enviar(1).then(() => { cola.ocupada = false; if (cola.pendiente) { cola.pendiente = false; this.subir(id); } }), 700);
  },
};

const VOCES = { A: 'airy', B: 'rounded', C: 'glassy' };
const audio = {
  turno: 0,
  parar() { this.turno++; servicios.tts?.stop(); window.speechSynthesis?.cancel(); },
  async decir(lineas, ritmo = 1) {
    this.parar();
    const turno = this.turno, lista = typeof lineas === 'string' ? [['A', lineas]] : lineas;
    if (servicios.tts) {
      try {
        await servicios.tts.speak(lista.map(([voz, text]) => ({ text, voice: VOCES[voz] ?? 'airy' })), { language: 'en', rate: ritmo });
        return true;
      } catch (e) {
        if (turno !== this.turno || !['rate_limited', 'not_granted', 'unavailable', 'upstream_error', 'capability_disabled'].includes(e?.code)) return false;
      }
    }
    return this.navegador(lista, ritmo, turno);
  },
  async navegador(lista, ritmo, turno) {
    if (!window.speechSynthesis) return false;
    const voces = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
    if (!voces.length && speechSynthesis.getVoices().length) return false;
    const britanicas = voces.filter(v => /GB/i.test(v.lang)), elegidas = britanicas.length > 1 ? britanicas : voces;
    for (const [voz, texto] of lista) {
      if (turno !== this.turno) return false;
      await new Promise(fin => {
        const frase = new SpeechSynthesisUtterance(texto), n = 'ABC'.indexOf(voz);
        frase.lang = 'en-GB'; frase.rate = ritmo * .95; frase.pitch = [1, .8, 1.2][n] ?? 1;
        if (elegidas.length) frase.voice = elegidas[n % elegidas.length] ?? elegidas[0];
        frase.onend = frase.onerror = fin;
        speechSynthesis.speak(frase);
      });
    }
    return true;
  },
};

/* Corrección de frases escritas: [a|b] son alternativas y [|a] es opcional. */
const expandir = patron => {
  const m = /\[([^\[\]]*)\]/.exec(patron);
  if (!m) return [patron.replace(/\s+/g, ' ').replace(/ ([,.?!])/g, '$1').trim()];
  return m[1].split('|').flatMap(o => expandir(patron.slice(0, m.index) + o + patron.slice(m.index + m[0].length)));
};
const NUMEROS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const AMERICANO = { color: 'colour', favorite: 'favourite', traveling: 'travelling', traveled: 'travelled', realize: 'realise', realized: 'realised', apologize: 'apologise', organized: 'organised', organize: 'organise', center: 'centre', theater: 'theatre', meters: 'metres', kilometers: 'kilometres', gray: 'grey', behavior: 'behaviour', humor: 'humour', labor: 'labour', honor: 'honour', flavor: 'flavour', favor: 'favour', rumor: 'rumour', analyze: 'analyse', traveler: 'traveller', canceling: 'cancelling', organizers: 'organisers', organizer: 'organiser', learned: 'learnt', alright: 'all right', mom: 'mum', neighbor: 'neighbour', neighbors: 'neighbours', ok: 'okay', canceled: 'cancelled', recognize: 'recognise' };
const normalizar = texto => texto.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.,!?;:"()¿¡…]/g, ' ').replace(/[-–—]/g, ' ')
  .replace(/\b(do|does|did|is|are|was|were|have|has|had|wo|ca|could|would|should|must|need|might)nt\b/g, "$1n't").replace(/\b(that|what|there|where|who|he|she)s\b/g, "$1's").replace(/\b(you|they)(ll|d)\b/g, "$1'$2").replace(/\b(i)m\b|\b(you|they)re\b|\b(i|you|they|we)ve\b/g, (p, a, b, c) => a ? "i'm" : b ? b + "'re" : c + "'ve")
  .replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b|\bcannot\b/g, 'can not').replace(/n't\b/g, ' not')
  .replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')
  .replace(/\b\d+\b/g, n => NUMEROS[n] ?? n).replace(/\b[a-z]+\b/g, p => Object.hasOwn(AMERICANO, p) ? AMERICANO[p] : p).replace(/\s+/g, ' ').trim();
/* Solo en frases por traducir: palabras intercambiables que no hace falta repetir en cada patrón. */
const EQUIVALENTES = { everybody: 'everyone', somebody: 'someone', anybody: 'anyone', nobody: 'no one', movie: 'film', movies: 'films', television: 'tv', telly: 'tv', father: 'dad', mother: 'mum', till: 'until', bicycle: 'bike', cellphone: 'phone', smartphone: 'phone', mobile: 'phone', holidays: 'holiday' };
const unificar = texto => texto.replace(/\b(mobile|cell) phone\b/g, 'phone').replace(/\b[a-z]+\b/g, p => Object.hasOwn(EQUIVALENTES, p) ? EQUIVALENTES[p] : p);
const lecturas = texto => {
  let salidas = [''];
  for (const parte of normalizar(texto).split(/('s\b|'d\b)/)) {
    const opciones = parte === "'s" ? ["'s", ' is', ' has'] : parte === "'d" ? [' would', ' had'] : [parte];
    salidas = salidas.flatMap(s => opciones.map(o => s + o)).slice(0, 40);
  }
  return salidas;
};
const distancia = (a, b) => {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    fila = nueva;
  }
  return fila[b.length];
};
/* Se perdonan hasta dos erratas en palabras largas; una -s o una -d final de más o de menos es gramática, y escribir otra palabra que existe es un fallo. */
const palabrasReales = new Set('wrote write drive drove rise raise rose chose choose would could advice advise affect effect these those women woman become became begin began begun drink drank drunk swim swam swum other another month mouth house horse watch catch later latter price prize practice practise loose lose quite quiet where were whether weather which witch thing think though through thought taught teach reach touch brake break broke steal steel piece peace plane plain great greet heard heart start stare speak spoke wake woke throw threw blew blow grew grow knew know known hanged hang hung shoot shout sheet short shirt skirt store story stood stand spend spent send sent built build feel fell felt fall sleep slept leave leaving living lived love loved'.split(' '));
const aprenderPalabras = textos => textos.forEach(t => normalizar(t).split(/[^a-z]+/).forEach(p => p.length > 3 && palabrasReales.add(p)));
const esErrata = (a, b) => {
  const x = a.split(' '), y = b.split(' ');
  if (x.length !== y.length) return false;
  const distintas = x.map((p, i) => [p, y[i]]).filter(([p, q]) => p !== q);
  const sinFinal = t => t.replace(/[sdn]$/, '');
  return distintas.length > 0 && distintas.length < 3 && distintas.every(([p, q]) => p + q === 'mimy' || (q.length >= 5 && !palabrasReales.has(p) && distancia(p, q) === 1 && sinFinal(p) !== sinFinal(q)));
};
const corregir = (respuesta, patrones, libre = false) => {
  const leer = t => libre ? lecturas(t).map(unificar) : lecturas(t), validas = patrones.flatMap(expandir), mias = leer(respuesta);
  let mejor = validas[0], menor = Infinity;
  for (const v of validas) {
    const suyas = leer(v);
    if (suyas.some(s => mias.includes(s))) return { ok: true, cercana: v };
    const d = distancia(mias[0].split(' '), suyas[0].split(' ')) + distancia(mias[0], suyas[0]) / 1000;
    if (d < menor) { menor = d; mejor = v; }
  }
  return { ok: mias.some(m => leer(mejor).some(s => esErrata(m, s))), errata: true, cercana: mejor };
};
const compararPalabras = (mia, buena) => {
  const a = mia.trim().split(/\s+/).filter(Boolean), b = buena.split(/\s+/), igual = (x, y) => normalizar(x) === normalizar(y);
  const t = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = igual(a[i], b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const salida = []; let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && igual(a[i], b[j])) { salida.push(esc(b[j])); i++; j++; }
    else if (j >= b.length || (i < a.length && t[i + 1][j] >= t[i][j + 1])) salida.push(`<del>${esc(a[i++])}</del>`);
    else salida.push(`<ins>${esc(b[j++])}</ins>`);
  }
  return { html: salida.join(' '), aciertos: t[0][0], total: b.length };
};
if (typeof module !== 'undefined') module.exports = { expandir, normalizar, corregir, compararPalabras, fusionar, aprenderPalabras };
