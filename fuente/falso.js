// Imitación de window.claude para probar en local
(() => { const docs = JSON.parse(localStorage.__bd || '{}'); let oye = []; const foto = () => ({ metadata: { fromCache: false }, docs: Object.entries(docs).map(([id, d]) => ({ id, exists: true, data: () => d })) });
const correccion = { nivel: 'B1', resumen: 'Bien.', corregido: 'I went <b>.', errores: [{ mal: 'I have went', bien: 'I went', porque: 'pasado', es: 'Fui al cine ayer.', en: 'I went to the cinema yesterday.' }], mejora: 'x' };
const sample = async (m, o) => { o?.onText?.({ text: 'Nice! What next?' }); return { text: 'Nice! What next?' }; };
sample.json = async p => p.includes('listening de') ? { titulo: 'T', lineas: [['A', 'Hello there my friend.'], ['B', 'Hi.']], preguntas: [{ q: 'Who?', o: ['a', 'b', 'c'] }] } : p.includes('8 frases') ? [{ es: 'Hola', r: ['Hello'], x: '' }] : p.includes('¿Es inglés') ? { vale: true, porque: 'sí' } : correccion;
const s = { sample, tts: { speak: async () => {}, stop() {} }, user: { id: async () => 'u1' }, db: { collection: () => ({ onSnapshot(f) { oye.push(f); setTimeout(() => f(foto()), 50); }, doc: id => ({ set: async d => { docs[id] = structuredClone(d); localStorage.__bd = JSON.stringify(docs); oye.forEach(f => f(foto())); } }) }) } };
window.claude = { use: async n => s[n] ?? null }; })();
