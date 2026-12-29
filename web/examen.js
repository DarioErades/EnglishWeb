/* Formato oficial de cada parte (cambridgeenglish.org, consultado en diciembre de 2026). */
const EXAMENES = {
  b2: { nombre: 'B2 First', web: 'https://www.cambridgeenglish.org/exams-and-tests/qualifications/first/format/', resumen: 'Reading and Use of English, 1 h 15 min. Writing, 1 h 20 min. Listening, unos 40 min. Speaking, unos 14 min en pareja.' },
  c1: { nombre: 'C1 Advanced', web: 'https://www.cambridgeenglish.org/exams-and-tests/qualifications/advanced/format/', resumen: 'Reading and Use of English, 1 h 30 min. Writing, 1 h 30 min. Listening, unos 40 min. Speaking, unos 15 min en pareja.' },
};
const PARTES = {
  'b2-u1': ['Use of English Part 1', '8 huecos con cuatro opciones.', 'Mira las palabras de alrededor: casi siempre decide la preposición o la pareja habitual (make a mistake, do harm).'],
  'b2-u2': ['Use of English Part 2', '8 huecos sin opciones, una palabra en cada uno.', 'Suelen ser palabras pequeñas: preposiciones, auxiliares, artículos, relativos y conectores.'],
  'b2-u3': ['Use of English Part 3', '8 palabras que hay que transformar.', 'Decide primero si falta un nombre, un adjetivo o un adverbio. Vigila los negativos (un-, dis-, im-) y los plurales.'],
  'b2-u4': ['Use of English Part 4', '6 transformaciones, de 2 a 5 palabras, hasta 2 puntos cada una.', 'No cambies la palabra dada. Las contracciones cuentan como dos palabras.'],
  'b2-r5': ['Reading Part 5', 'Un texto largo y 6 preguntas con cuatro opciones.', 'Busca en el texto la frase que prueba tu respuesta. Las falsas suelen repetir palabras del texto.'],
  'b2-r6': ['Reading Part 6', 'Un texto con 6 frases quitadas y una que sobra.', 'Fíjate en lo que apunta atrás: it, this, she, however, by then.'],
  'b2-r7': ['Reading Part 7', '10 afirmaciones que repartir entre varios textos.', 'Lee primero las afirmaciones. El texto dirá lo mismo con otras palabras.'],
  'b2-w1': ['Writing Part 1', 'Ensayo obligatorio de 140 a 190 palabras.', 'Introducción, un párrafo por idea (las dos dadas y una tuya) y conclusión con tu opinión.'],
  'b2-w2': ['Writing Part 2', 'Un texto a elegir, de 140 a 190 palabras.', 'Contesta a todo lo que te piden y ajusta el tono: cercano con un amigo, formal en un informe.'],
  'b2-l2': ['Listening Part 2', 'Un monólogo y 10 frases que completar.', 'Escribe exactamente lo que oyes, de una a tres palabras. Las frases siguen el orden del audio.'],
  'b2-l3': ['Listening Part 3', '5 personas y 8 opciones; sobran tres.', 'Quédate con la idea general de cada persona. Oír una palabra de la opción no basta.'],
  'b2-l4': ['Listening Parts 1 y 4', 'Preguntas con tres opciones, A, B y C.', 'Lee las preguntas antes de escuchar. A menudo se mencionan las tres opciones y solo una responde.'],
  'b2-s1': ['Speaking Part 1', 'Preguntas personales, unos 2 minutos.', 'Contesta con dos o tres frases y da siempre un motivo o un ejemplo.'],
  'b2-s2': ['Speaking Part 2', 'Comparar dos fotos durante 1 minuto.', 'Di qué tienen en común y en qué se diferencian, y especula: they might be, they look as if.'],
  'b2-s3': ['Speaking Part 3', 'Debatir varias ideas 2 minutos y decidir en 1.', 'Comenta varias ideas, compáralas y llega a una decisión. Pide opinión: what do you think about…?'],
  'b2-s4': ['Speaking Part 4', 'Preguntas de opinión, unos 4 minutos.', 'Opinión, razón y ejemplo. Si dudas, gana tiempo: that’s an interesting question.'],
  'c1-u1': ['Use of English Part 1', '8 huecos con cuatro opciones.', 'Aquí manda la colocación exacta: shed light on, take its toll. Prueba la frase entera.'],
  'c1-u2': ['Use of English Part 2', '8 huecos sin opciones, una palabra en cada uno.', 'Busca estructuras fijas: no sooner… than, not only… but, as for, let alone.'],
  'c1-u3': ['Use of English Part 3', '8 palabras que hay que transformar.', 'A veces hay que hacer dos cambios: prefijo y sufijo (believe, unbelievably).'],
  'c1-u4': ['Use of English Part 4', '6 transformaciones, de 3 a 6 palabras, hasta 2 puntos cada una.', 'No cambies la palabra dada. Suele haber dos cambios: gramática y vocabulario.'],
  'c1-r5': ['Reading Part 5', 'Un texto largo y 6 preguntas con cuatro opciones.', 'Preguntan por actitud, tono e intención. Pregúntate por qué el autor cuenta cada cosa.'],
  'c1-r6': ['Reading Part 6', '4 textos sobre un tema y 4 preguntas que los comparan.', 'Anota la postura de cada experto en cada punto antes de contestar.'],
  'c1-r7': ['Reading Part 7', 'Un texto con 6 párrafos quitados y uno que sobra.', 'Aquí practicas con párrafos cortos. Busca nombres, pronombres y cambios de tiempo que encajen por los dos lados.'],
  'c1-r8': ['Reading Part 8', '10 afirmaciones que repartir entre varios textos.', 'Subraya la idea de cada afirmación. El texto la dirá sin usar sus palabras.'],
  'c1-w1': ['Writing Part 1', 'Ensayo obligatorio de 220 a 260 palabras.', 'Elige dos de los tres puntos, di cuál pesa más y justifícalo. No copies las opiniones dadas.'],
  'c1-w2': ['Writing Part 2', 'Un texto a elegir, de 220 a 260 palabras.', 'Informe y propuesta: títulos, tono neutro y recomendaciones claras.'],
  'c1-l2': ['Listening Part 2', 'Un monólogo y 8 frases que completar.', 'Escribe exactamente lo que oyes. Cuidado con la información que se da y luego se corrige.'],
  'c1-l4': ['Listening Part 4', '5 personas y dos tareas a la vez, con 8 opciones cada una.', 'En cada escucha resuelve las dos tareas. Suelen decirlo sin nombrarlo.'],
  'c1-l1': ['Listening Parts 1 y 3', 'Conversaciones con preguntas de opción múltiple.', 'Preguntan por opiniones y por si están de acuerdo, más que por datos.'],
  'c1-s1': ['Speaking Part 1', 'Preguntas personales, unos 2 minutos.', 'Respuestas naturales y desarrolladas, sin discursos aprendidos.'],
  'c1-s2': ['Speaking Part 2', 'Elegir dos fotos de tres y hablar 1 minuto.', 'Compara y especula. Contesta a las dos preguntas; describir no basta.'],
  'c1-s3': ['Speaking Part 3', 'Debatir varias ideas 2 minutos y decidir en 1.', 'Relaciona unas ideas con otras y justifica la decisión.'],
  'c1-s4': ['Speaking Part 4', 'Preguntas de opinión, unos 5 minutos.', 'Matiza: to some extent, it depends on, that said.'],
};
const nombreParte = clave => `${EXAMENES[clave.slice(0, 2)].nombre} · ${PARTES[clave][0]}`;
const nivelUnidad = n => n < 21 ? 'b2' : 'c1';
const claseDe = clave => clave.slice(3, 4);

/* Ejercicios disponibles de cada parte, en el orden del curso. */
const almacenExamen = {
  por: {},
  alta(paso, unidad) { (this.por[paso.parte] ??= []).push({ paso, unidad }); },
  hechos: () => almacen.leer('examen', { c: {} }).c,
  elegir(clave, n = 1) {
    const hechos = this.hechos(), hasta = vistasHasta(), lista = this.por[clave] ?? [], nuevos = lista.filter(x => !hechos[x.paso.id]);
    const vistos = nuevos.filter(x => x.unidad < hasta), futuros = nuevos.filter(x => x.unidad >= hasta).reverse();
    return [...vistos, ...futuros, ...barajar(lista.filter(x => hechos[x.paso.id]))].slice(0, n).map(x => x.paso);
  },
  quedan(clave) { const hechos = this.hechos(); return (this.por[clave] ?? []).filter(x => !hechos[x.paso.id]).length; },
  anotar(r) {
    if (!r.parte || r.repetida) return;
    const ok = r.parciales ? r.parciales.filter(p => p.ok).length : +(r.ok ?? 0), total = r.ok === undefined ? 0 : r.parciales?.length ?? 1, d = almacen.leer('examen', { c: {}, p: {} });
    almacen.guardar('examen', { c: { ...d.c, [r.id]: 1 }, p: total ? sumarMarca(d.p ?? {}, r.parte, ok, total) : d.p ?? {} });
  },
};
const cuantos = clave => /u4$/.test(clave) ? 6 : 1;
const simulacro = (nivel, clase) => Object.keys(PARTES).filter(k => k.startsWith(nivel + '-' + clase)).flatMap(k => almacenExamen.elegir(k, cuantos(k)));
