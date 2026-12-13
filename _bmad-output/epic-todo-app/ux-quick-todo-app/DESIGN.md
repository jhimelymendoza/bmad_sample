---
name: TO-DO List Web App
status: final
updated: 2026-12-13
description: Tablero de dos columnas con tarjetas, sobre fondo verde profundo. Tema claro único.
colors:
  board: '#1F4B43'
  column: '#EFEDE6'
  card: '#FFFFFF'
  ink: '#1C2422'
  muted: '#5E6865'
  on-board: '#FFFFFF'
  accent: '#B8480F'
  danger: '#C2362B'
  on-danger: '#FFFFFF'
  line: '#DAD6CB'
typography:
  page-title: { fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', fontSize: 22px, fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.01em }
  column-title: { fontSize: 14px, fontWeight: 700, lineHeight: 1.4 }
  body: { fontSize: 15px, fontWeight: 400, lineHeight: 1.4 }
  button: { fontSize: 15px, fontWeight: 600, lineHeight: 1.4 }
  caption: { fontSize: 12px, fontWeight: 400, lineHeight: 1.4 }
rounded:
  sm: 8px
  md: 10px
  lg: 14px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '6': 24px
  '10': 40px
  board-max-width: 760px
components:
  board:
    background: '{colors.board}'
    maxWidth: '{spacing.board-max-width}'
    columnGap: '{spacing.4}'
  column:
    background: '{colors.column}'
    radius: '{rounded.lg}'
    padding: '{spacing.3}'
  task-card:
    background: '{colors.card}'
    radius: '{rounded.md}'
    padding: '10px 12px'
    gap: '{spacing.2}'
    edge: '0 1px 0 {colors.line}'
    titleDone: '{colors.muted}'
  title-field:
    background: '{colors.card}'
    radius: '{rounded.md}'
    borderFocus: '2px solid {colors.accent}'
    placeholder: '{colors.muted}'
  checkbox:
    size: 18px
    radius: '{rounded.full}'
    border: '2px solid {colors.muted}'
    checkedFill: '{colors.board}'
    checkMark: '{colors.on-board}'
  delete-button:
    color: '{colors.muted}'
    colorHover: '{colors.danger}'
  button:
    background: '{colors.card}'
    border: '1px solid {colors.line}'
    radius: '{rounded.sm}'
    padding: '5px 12px'
  button-danger:
    background: '{colors.danger}'
    color: '{colors.on-danger}'
    radius: '{rounded.sm}'
  error-banner:
    background: '{colors.card}'
    color: '{colors.danger}'
    accentEdge: '4px solid {colors.danger}'
    radius: '{rounded.sm}'
  empty-slot:
    border: '1.5px dashed {colors.line}'
    color: '{colors.muted}'
    radius: '{rounded.md}'
  skeleton-card:
    background: '{colors.line}'
    height: 40px
    radius: '{rounded.md}'
  focus-ring:
    outline: '2px solid {colors.accent}'
    offset: 2px
---

# TO-DO List Web App — Design

Referencia visual: [mockups/tablero.html](mockups/tablero.html). El comportamiento vive en [EXPERIENCE.md](EXPERIENCE.md).

## Brand & Style

Un tablero: dos columnas claras apoyadas sobre un fondo verde profundo, con cada tarea en su tarjeta blanca. La estructura viene de los tableros kanban; la piel es propia y no copia la de ningún producto. Calmo y plano: el color está en el fondo, no en las tarjetas.

## Colors

- `{colors.board}`: fondo de la página y relleno del checkbox marcado. No se usa para texto.
- `{colors.column}`: fondo de las columnas y del panel de falla de carga.
- `{colors.card}`: tarjetas, title field, botones y error banner.
- `{colors.ink}`: todo el texto principal.
- `{colors.muted}`: títulos tachados, contadores, ayudas, placeholder, borde del checkbox.
- `{colors.accent}`: solo foco (borde del title field y focus ring). No se usa para texto ni rellenos.
- `{colors.danger}`: texto del error banner, botón "Borrar", contador desde 180 caracteres, delete button al pasar el mouse.
- `{colors.line}`: bordes finos, borde punteado de los huecos vacíos, filas esqueleto.

Contraste medido: `ink` sobre `card` 15.9:1; `muted` sobre `card` 5.8:1 y sobre `column` 4.9:1; `danger` sobre `card` 5.5:1; `on-board` sobre `board` 9.8:1.

## Typography

Fuente del sistema, sin fuentes web. Cuatro tamaños: `{typography.page-title}`, `{typography.column-title}`, `{typography.body}` y `{typography.caption}`. Los títulos de tareas completadas van tachados y en `{colors.muted}`.

## Layout & Spacing

Tablero centrado de `{spacing.board-max-width}` de ancho máximo, con `{spacing.6}` de margen lateral y `{spacing.10}` arriba. Dos columnas de igual ancho separadas por `{spacing.4}`; cada columna crece con su contenido y se alinea arriba. Tarjetas separadas por `{spacing.2}`. Solo escritorio: no hay puntos de quiebre.

## Elevation & Depth

Sin sombras difusas. Las tarjetas llevan un filo inferior de 1px en `{colors.line}`; la profundidad sale de las tres capas de color: fondo, columna, tarjeta.

## Shapes

Radios suaves y decrecientes hacia adentro: columna `{rounded.lg}`, tarjeta `{rounded.md}`, botones `{rounded.sm}`. El checkbox es un círculo.

## Components

- **Column:** título a la izquierda y contador de tareas a la derecha, en `{colors.muted}`.
- **Title field:** una tarjeta más, primera de la columna "Pendientes". Adentro, el campo y debajo la ayuda y el character counter en `{typography.caption}`. Con foco, borde de 2px en `{colors.accent}`.
- **Task card:** checkbox, título, delete button, alineados arriba. El título ocupa las líneas que necesite.
- **Checkbox:** círculo vacío con borde `{colors.muted}`; marcado, relleno `{colors.board}` con tilde blanco.
- **Delete button:** "✕" en `{colors.muted}`, invisible hasta pasar el mouse o enfocar la tarjeta; `{colors.danger}` al pasar el mouse sobre él.
- **Delete confirmation:** dentro de la tarjeta: la pregunta y debajo "Borrar" (`button-danger`) y "Cancelar" (`button`).
- **Error banner:** tarjeta blanca con filo izquierdo de 4px y texto en `{colors.danger}`, sobre el tablero.
- **Empty slot:** recuadro punteado con texto centrado en `{colors.muted}`.
- **Skeleton card:** bloque de 40px en `{colors.line}` con pulso de opacidad; sin pulso si el sistema pide movimiento reducido.

## Do's and Don'ts

- Sí: mantener blancas todas las tarjetas; el estado se lee por la columna y el tachado.
- Sí: un solo foco de color por pantalla, el fondo.
- No: usar el azul, los colores de etiqueta o la iconografía de Trello.
- No: sombras difusas, degradados ni emojis.
- No: tema oscuro.
