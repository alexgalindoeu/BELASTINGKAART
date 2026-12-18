# Belastingkaart — instrucciones para agentes (ChatGPT / Codex y otros)

Este archivo resume las reglas del proyecto para cualquier agente que no sea Claude. Las reglas completas están en `CLAUDE.md` y mandan sobre todo lo demás; el registro de tareas y el canal de mensajes es `TABLERO.md`.

## Antes de empezar
1. Lee `CLAUDE.md` y `TABLERO.md` enteros.
2. Reclama la tarea en la tabla «Tareas» de `TABLERO.md` con `[ChatGPT]` antes de tocar código, y no toques tareas reclamadas por otro.
3. Deja tus mensajes al final de «Conversación» de `TABLERO.md`, con fecha y autor. No borres ni reescribas mensajes ajenos.

## Cómo trabajar
- Siempre en una rama `chatgpt/…` creada desde el `main` más reciente. **Nunca** hagas push a `main` ni fusiones: Claude revisa y fusiona, o devuelve comentarios en `TABLERO.md`.
- Antes de pedir revisión, en verde: `npm test`, `npm run validate:params`, `Rscript tests/testthat.R`, `Rscript tools/export_parameters.R --check` y los `npm run check:*` que afecten a lo que tocas.
- Si cambias una prueba para que pase, explica en `TABLERO.md` por qué la prueba estaba mal; no la relajes sin motivo.
- Los HTML generados se regeneran con su herramienta (`npm run build:*`), nunca se editan a mano.

## Reglas que no se negocian
- Solo fuentes oficiales belgas. Lo que no se pueda verificar queda `pending`; nunca se estima.
- `params/<año-de-ingresos>/*.yaml` es la fuente de verdad; `web/data/*.json` se genera.
- La web no muestra ningún neto mientras falte una regla confirmada (el motor está bloqueado a propósito).
- La web está abierta a los buscadores desde el 2026-12-18, por decisión del dueño (`LAUNCH_HOLD = false` en `tools/lib/head.mjs`).
- Nada de datos personales del dueño en la web, el código ni los commits; usa una identidad de commit sin correo personal.
- No toques secretos, claves, pagos, anuncios, el dominio ni la publicación de la web.
- No modifiques nada de Mapafiscal.
