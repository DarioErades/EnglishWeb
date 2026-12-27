/* Convierte bloques-*.txt en web/datos/curso.json y avisa de lo que no cuadra. */
const fs = require('fs'), path = require('path');
global.window = {};
const { expandir } = require('../web/nucleo.js');
const semanas = [], controles = [], avisos = [];
const partir = (t, sep) => t.split(sep).map(x => x.trim());
let s, donde, ultimo;
for (const f of fs.readdirSync(__dirname).filter(x => /^bloques-\d+\.txt$/.test(x)).sort()) for (const linea of fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n')) {
  if (!linea.trim()) continue;
  const clave = linea[0], resto = linea.slice(1).trim(), c = partir(resto, ' | ');
  const mal = m => avisos.push(`${f} semana ${semanas.length}: ${m}: ${linea}`);
  if (/^[ABC]: /.test(linea)) { ultimo.lineas.push([clave, linea.slice(3).trim()]); continue; }
  if (clave === '#') { s = { nivel: c[0], tema: c[1], titulo: c[2], regla: { texto: [], ejemplos: [] }, g: [], f: [], e: [], p: [], v: [], t: [], L: null, R: null, S: '', W: '' }; semanas.push(s); donde = s; }
  else if (clave === '=') { donde = { titulo: resto }; controles.push(donde); }
  else if (clave === '>') s.regla.texto.push(resto);
  else if (clave === '+') { const e = partir(resto, ' = '); if (e.length !== 2) mal('ejemplo'); s.regla.ejemplos.push(e); }
  else if (clave === '!') { if (c.length !== 3) mal('error'); s.e.push({ q: c[0], r: partir(c[1], ' || '), x: c[2] }); }
  else if (clave === 'g' || clave === 'p') { const o = partir(c[1] ?? '', ' / '); if (o.length < 3 || new Set(o).size !== o.length || !c[0].includes('___')) mal('opciones'); s[clave].push({ t: 'op', q: c[0], o, x: c[2] ?? '' }); }
  else if (clave === 'h') { if (!c[0].includes('___') || !c[1]) mal('hueco'); s.g.push({ t: 'hueco', q: c[0], r: partir(c[1], ' / '), x: c[2] ?? '' }); }
  else if (clave === 'f') { if (c.length < 2) mal('frase'); const r = partir(c[1], ' || '); if ((c[1].match(/\[/g) ?? []).length !== (c[1].match(/\]/g) ?? []).length) mal('corchetes'); if (r.flatMap(expandir).length > 400) mal('demasiadas variantes'); s.f.push({ es: c[0], r, x: c[2] ?? '' }); }
  else if (clave === 'v') { const v = partir(resto, ' = '); if (v.length !== 3) mal('vocabulario'); s.v.push({ en: v[0], es: v[1], ej: v[2] }); }
  else if (clave === 't') { const r = partir(c[3] ?? '', ' / '); if (c.length !== 4 || !c[2].includes('___') || r.some(x => !x.toLowerCase().includes(c[1].toLowerCase()))) mal('transformación'); if (r.some(x => x.replace(/n't/g, ' not').split(' ').length > 6)) mal('muy larga'); s.t.push({ a: c[0], k: c[1], q: c[2], r }); }
  else if (clave === 'L') s.L = ultimo = { titulo: resto, lineas: [], preguntas: [] };
  else if (clave === 'R') s.R = ultimo = { titulo: resto, texto: [], preguntas: [] };
  else if (clave === '~') ultimo.texto.push(resto);
  else if (clave === '?') { const o = partir(c[1], ' / '); if (o.length < 3) mal('pregunta'); ultimo.preguntas.push({ q: c[0], o }); }
  else if (clave === 'S' || clave === 'W') donde[clave] = resto;
  else if (clave === 'C' || clave === 'F') { const [titulo, texto] = c; donde[clave === 'C' ? 'cloze' : 'formacion'] = { titulo, texto }; const n = (texto.match(/\{/g) ?? []).length; if (n !== 8) mal(`huecos ${n}`); }
  else mal('línea desconocida');
}
semanas.forEach((x, i) => {
  const cuentas = { g: 8, f: 8, e: 2, p: 5, v: 8, t: 3 };
  for (const [k, n] of Object.entries(cuentas)) if (x[k].length < n) avisos.push(`semana ${i + 1}: ${k}=${x[k].length}`);
  if (!x.L || x.L.preguntas.length < 3 || !x.R || x.R.preguntas.length < 3 || !x.S || !x.W) avisos.push(`semana ${i + 1}: falta L/R/S/W`);
  x.v.forEach(v => { const raiz = v.en.replace(/^to /, '').split(' ')[0].slice(0, 4); if (!new RegExp(`\\b${raiz}`, 'i').test(v.ej)) avisos.push(`semana ${i + 1}: «${v.en}» no sale en su ejemplo`); });
});
const palabras = semanas.flatMap(x => x.v.map(v => v.en)); palabras.filter((p, i) => palabras.indexOf(p) !== i).forEach(p => avisos.push('repetida: ' + p));
fs.writeFileSync(path.join(__dirname, '../web/datos/curso.json'), '{"semanas":[\n' + semanas.map(x => JSON.stringify(x)).join(',\n') + '\n],"controles":[\n' + controles.map(x => JSON.stringify(x)).join(',\n') + '\n]}\n');
console.log(semanas.length, 'semanas', controles.length, 'controles'); avisos.forEach(a => console.log('-', a));
