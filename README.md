# Línea B2

Web para aprender inglés desde A2/B1 hasta B2/C1 con lecciones de unos 15 minutos al día: 52 semanas, 13 bloques, prueba de nivel, repaso espaciado, listening, speaking, writing y refuerzo de lo que más cuesta.

## Abrirla en local

```
cd web && python3 -m http.server 8000
```

Fuera de claude.ai funcionan las lecciones, la prueba y los repasos. El progreso se guarda en el navegador y la voz es la del sistema. La corrección de textos, la conversación, el dictado por voz y el progreso en la cuenta solo funcionan en la versión de claude.ai.

## Estructura

- `web/`: la aplicación, sin compilación ni dependencias.
  - `nucleo.js`: guardado, audio y corrección de frases.
  - `ejercicios.js`: tipos de ejercicio y sesiones.
  - `curso.js`: composición de lecciones, repasos y nivel.
  - `app.js`: páginas.
  - `datos/`: curso y prueba de nivel.
- `fuente/`: contenido del curso en texto, compilador y pruebas.

## Cambiar el contenido

Edita `fuente/bloques-*.txt` y ejecuta `node fuente/compilar.js`. Añade ejercicios solo al final de cada lista: su posición es el identificador del progreso guardado.

| Línea | Contenido |
| --- | --- |
| `#` `>` `+` `!` | semana, regla, ejemplo, error que corregir |
| `g` `h` `p` | opciones (la correcta primero), hueco escrito, preposición |
| `f` `t` `v` | frase por traducir, transformación, vocabulario |
| `L` `A:` `B:` `C:` | listening y sus voces |
| `R` `~` `?` | lectura, párrafo, pregunta |
| `S` `W` | consignas de speaking y writing |
| `=` `C` `F` | control de bloque y sus textos con huecos |

En las frases, `[a|b]` son alternativas, `[|a]` es opcional y ` || ` separa traducciones distintas.

## Pruebas

Con Playwright instalado: `node fuente/probar-prueba.js`, `node fuente/probar-curso.js` y `node fuente/probar-recarga.js`.
