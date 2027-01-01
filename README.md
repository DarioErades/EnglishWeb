# Línea B2

Web para aprender inglés a tu ritmo desde B1 hasta B2/C1: 52 unidades en 13 bloques, sin calendario, con ejercicios que siguen el formato del B2 First (bloques 2 a 7) y del C1 Advanced (bloques 8 a 13). Incluye prueba de nivel, repaso espaciado, listening, speaking, writing y simulacros con reloj.

## Abrirla en local

```
cd web && python3 -m http.server 8000
```

Fuera de claude.ai funcionan las lecciones, la prueba y los repasos. El progreso se guarda en el navegador y la voz es la del sistema. La corrección de textos, la conversación, el dictado por voz y el progreso en la cuenta solo funcionan en la versión de claude.ai.

## Estructura

- `web/`: la aplicación, sin compilación ni dependencias.
  - `nucleo.js`: guardado, audio y corrección de frases.
  - `ejercicios.js`: tipos de ejercicio y sesiones.
  - `examen.js`: partes de los dos exámenes, consejos y simulacros.
  - `curso.js`: composición de lecciones, repasos y nivel.
  - `app.js`: páginas.
  - `datos/`: curso y prueba de nivel.
- `fuente/`: contenido del curso en texto, compilador y pruebas.

## Cambiar el contenido

Edita `fuente/bloques-*.txt` (temas) o `fuente/examen-*.txt` (material de examen) y ejecuta `node fuente/compilar.js`. Añade ejercicios solo al final de cada lista: su posición es el identificador del progreso guardado.

| Línea | Contenido |
| --- | --- |
| `#` `>` `+` `!` | unidad, regla, ejemplo, error que corregir |
| `g` `h` `p` | opciones (la correcta primero), hueco escrito, preposición |
| `f` `t` `v` | frase por traducir, transformación, vocabulario |
| `L` `A:` `B:` `C:` | listening y sus voces |
| `R` `~` `?` | lectura, párrafo, pregunta |
| `S` `W` | consignas de speaking y writing |
| `=` `C` `F` | control de bloque y sus textos con huecos |

En `examen-*.txt`, `@ 5` abre una unidad y `@ c3` un control: `M`, `C`, `F` y `t` son las partes 1 a 4 de Use of English; `E2` y `E3`, listenings; `R5` a `R8`, lecturas; `S` y `W`, consignas con su parte. En `M` la primera opción es la correcta.

`extra-*.txt` guarda, por unidad (`@ 5`), frases `f` y huecos `p` de reserva: lo ya acertado no se vuelve a preguntar (`vistos` en `curso.js`) y, cuando la reserva baja, Claude inventa más.

Los listenings y dictados se pueden saltar: quedan en `audios` y se recuerdan al empezar cada lección (`fuente/probar-pendientes.js`).

En las frases, `[a|b]` son alternativas, `[|a]` es opcional y ` || ` separa traducciones distintas.

## Pruebas

Con Playwright instalado: `node fuente/probar-prueba.js`, `node fuente/probar-curso.js`, `node fuente/probar-examen.js`, `node fuente/probar-repeticion.js` y `node fuente/probar-recarga.js`.
