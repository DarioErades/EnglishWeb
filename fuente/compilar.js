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
/* examen-*.txt: material con formato de examen por unidad (@ 5) o por control (@ c3). */
let u, nivel;
const dentro = (titulo, texto, mal) => { const preguntas = []; const t = texto.replace(/\{(.+?)\}/g, (_, h) => { const o = partir(h, '/'); if (o.length !== 4 || new Set(o).size !== 4) mal('opciones ' + h); preguntas.push({ q: String(preguntas.length + 1), o }); return `[${preguntas.length}]`; }); if (preguntas.length !== 8) mal('huecos ' + preguntas.length); return { titulo, texto: t, preguntas }; };
for (const f of fs.readdirSync(__dirname).filter(x => /^examen-\d+\.txt$/.test(x)).sort()) for (const linea of fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n')) {
  if (!linea.trim()) continue;
  const [, clave, resto] = linea.match(/^(\S+)\s+(.*)$/), c = partir(resto, ' | ');
  const mal = m => avisos.push(`${f} @${u}: ${m}: ${linea.slice(0, 160)}`);
  const huecos = () => { if ((c[1]?.match(/\{/g) ?? []).length !== 8) mal('no son 8 huecos'); return { titulo: c[0], texto: c[1] }; };
  if (clave === '@') { u = resto; const esControl = u[0] === 'c', i = +u.replace('c', ''); donde = esControl ? controles[i] : semanas[i]; nivel = (esControl ? i : Math.floor(i / 3)) < 7 ? 'b2' : 'c1'; donde.x ??= {}; }
  else if (clave === 'M') donde.x.M = { ...dentro(c[0], c[1], mal), parte: nivel + '-u1' };
  else if (clave === 'C') donde.x.C = { ...huecos(), parte: nivel + '-u2' };
  else if (clave === 'F') { donde.x.F = { ...huecos(), parte: nivel + '-u3' }; for (const [, r, raiz] of c[1].matchAll(/\{(.+?):(.+?)\}/g)) if (!/^[A-Z]+$/.test(raiz) || r.toUpperCase() === raiz) mal('raíz ' + raiz); if ((c[1].match(/\{[^}]+:[A-Z]+\}/g) ?? []).length !== 8) mal('raíces'); }
  else if (clave === 't') { const r = partir(c[3] ?? '', ' / '), [min, max] = nivel === 'b2' ? [2, 5] : [3, 6]; if (c.length !== 4 || !c[2].includes('___')) mal('transformación'); for (const x of r) { const n = x.replace(/n't/g, ' not').replace(/'(ll|ve|re|d|m)\b/g, ' $1').split(' ').length; if (!x.toLowerCase().split(' ').some(p => [c[1].toLowerCase(), c[1].toLowerCase() + "n't"].includes(p))) mal('falta la clave en ' + x); if (n < min || n > max) mal(`${n} palabras en ${x}`); } (donde.t ??= []).push({ a: c[0], k: c[1], q: c[2], r }); }
  else if (/^[ABC]:$/.test(clave)) ultimo.lineas.push([clave[0], resto]);
  else if (clave === 'E2') donde.x.E = ultimo = { t: 'cloze', titulo: c[0], situacion: c[1], lineas: [], frases: [], parte: nivel + '-l2' };
  else if (clave === 'E3') donde.x.E = ultimo = { t: 'relaciona', titulo: c[0], situacion: c[1], lineas: [], tareas: [{ q: c[2], o: [], items: [] }, ...(c[3] ? [{ q: c[3], o: [], items: [] }] : [])], parte: nivel + (nivel === 'b2' ? '-l3' : '-l4') };
  else if (clave === 'R5') donde.x.R = ultimo = { t: 'lectura', titulo: resto, texto: [], preguntas: [], parte: nivel + '-r5' };
  else if (clave === 'R6') donde.x.R = ultimo = { t: 'relaciona', titulo: resto, texto: [], enlinea: true, tareas: [{ q: '', o: [], items: [] }], parte: nivel + (nivel === 'b2' ? '-r6' : '-r7') };
  else if (clave === 'R7' || clave === 'R8') donde.x.R = ultimo = { t: 'relaciona', titulo: resto, texto: [], secciones: true, tareas: [{ q: '', o: [], items: [] }], parte: nivel + (nivel === 'b2' ? '-r7' : clave === 'R8' ? '-r6' : '-r8') };
  else if (clave === '~') ultimo.texto.push(resto);
  else if (clave === '-' || clave === '*') ultimo.tareas[clave === '-' ? 0 : 1].o.push(resto);
  else if (clave === '?') {
    if (ultimo.frases) { if (!/\{.+\}/.test(resto)) mal('sin hueco'); ultimo.frases.push(resto); }
    else if (ultimo.preguntas) { const o = partir(c[1], ' / '); if (o.length !== 4) mal('pregunta'); ultimo.preguntas.push({ q: c[0], o }); }
    else { const r = 'ABCDEF'.indexOf(c[1]); if (r < 0 || r >= ultimo.texto.length) mal('sección'); ultimo.tareas[0].items.push({ q: c[0], r }); }
  }
  else if (clave === 'S') { if (!/^[1-4]$/.test(c[0])) mal('parte'); donde.x.S = { consigna: c.slice(1).join(' | '), parte: `${nivel}-s${c[0]}` }; }
  else if (clave === 'W') donde.x.W = { genero: c[0], consigna: c.slice(1).join(' | '), parte: `${nivel}-w${c[0] === 'Essay' ? 1 : 2}` };
  else mal('línea desconocida');
}
/* extra-*.txt: reserva por unidad para no repetir ejercicios ya vistos. */
for (const f of fs.readdirSync(__dirname).filter(x => /^extra-\d+\.txt$/.test(x)).sort()) for (const linea of fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n')) {
  if (!linea.trim()) continue;
  const c = partir(linea.slice(1).trim(), ' | '), mal = m => avisos.push(`${f}: ${m}: ${linea}`);
  if (linea[0] === '@') { donde = semanas[+c[0]]; donde.bf = []; donde.bp = []; }
  else if (linea[0] === 'f') { const r = partir(c[1] ?? '', ' || '); if (!c[1] || (c[1].match(/\[/g) ?? []).length !== (c[1].match(/\]/g) ?? []).length) mal('frase'); if (r.flatMap(expandir).length > 400) mal('demasiadas variantes'); donde.bf.push({ es: c[0], r, x: c[2] ?? '' }); }
  else if (linea[0] === 'p') { const o = partir(c[1] ?? '', ' / '); if (o.length !== 3 || new Set(o).size !== 3 || !c[0].includes('___')) mal('opciones'); donde.bp.push({ t: 'op', q: c[0], o, x: c[2] ?? '' }); }
  else mal('línea desconocida');
}
const enunciados = semanas.flatMap(s => [...s.f, ...(s.bf ?? [])].map(f => f.es).concat([...s.p, ...(s.bp ?? [])].map(p => p.q)));
enunciados.filter((e, i) => enunciados.indexOf(e) !== i).forEach(e => avisos.push('enunciado repetido: ' + e));
for (const [i, s] of [...semanas.entries(), ...controles.map((c, i) => ['c' + i, c])]) {
  const x = s.x; if (!x) continue;
  const mal = m => avisos.push(`@${i}: ${m}`), E = x.E, R = x.R;
  if (E?.frases) { if (E.frases.length < 8) mal('listening corto'); const dicho = E.lineas.map(l => l[1]).join(' ').toLowerCase(); for (const f of E.frases) for (const r of f.match(/\{(.+?)\}/)[1].split('/').slice(0, 1)) if (!dicho.includes(r.toLowerCase())) mal('no se oye: ' + r); }
  if (E?.tareas) { if (E.lineas.length !== 5) mal('voces'); for (const t of E.tareas) { if (t.o.length !== 8) mal('opciones ' + t.o.length); t.items = [0, 1, 2, 3, 4].map(r => ({ q: `Speaker ${r + 1}`, r })); } }
  if (R?.enlinea) { const n = (R.texto.join(' ').match(/\[\d\]/g) ?? []).length; if (n < 5 || R.tareas[0].o.length !== n + 1) mal(`huecos ${n}, frases ${R.tareas[0].o.length}`); R.tareas[0].items = Array.from({ length: n }, (_, r) => ({ q: String(r + 1), r })); }
  if (R?.preguntas && R.preguntas.length < 5) mal('preguntas');
  if (typeof i === 'number' && i > 4 && (!x.M || !x.C || !x.F || !E || !R || !x.S || !x.W || s.t.length < 6)) mal('incompleta ' + Object.keys(x) + ' t' + s.t.length);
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
