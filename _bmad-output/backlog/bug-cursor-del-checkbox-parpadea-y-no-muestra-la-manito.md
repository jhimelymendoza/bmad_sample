---
id: 1
type: bug
title: "El cursor sobre el checkbox de la task card parpadea y no muestra la manito"
parent: none
covers: []
invariants: []
context:
  - _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md
after: []
assignee: ""
refined: true
hitl: true
risk: low
severity: P3
---

# El cursor sobre el checkbox de la task card parpadea y no muestra la manito

## Description

Cuando el usuario pasa el mouse por el checkbox de una task card, el cursor parpadea y no queda como manito. El checkbox es clickeable (`EXPERIENCE.md`, Mouse), así que el cursor debe ser la manito, fija, mientras el mouse está sobre el checkbox. El defecto es solo visual: el click completa y reabre la `Task` bien. El usuario hace a mano la comprobación final en Chrome, porque los tests no ven el cursor del sistema.

## Reproduction

Entorno: Chrome en macOS, app en local (`npm start`, `ui` en `http://localhost:4200`).

1. Abrir `http://localhost:4200` con una o más `Task` en el tablero.
2. Pasar el mouse sobre el checkbox de una task card, sin hacer click.

- Actual: el cursor parpadea y no muestra la manito.
- Expected: el cursor muestra la manito, sin parpadeo, mientras el mouse está sobre el checkbox.

Pasa en las dos columnas, "Pendientes" y "Completadas". No hay errores en consola ni logs asociados.

## Cause Hypothesis

El defecto vive en cómo el navegador pinta el checkbox de la task card, no en una declaración faltante. Una inspección automatizada en Chrome 159 (2026-12-13) mostró que:

- el estilo calculado del checkbox es `cursor: pointer`, con y sin el mouse encima;
- el checkbox es el elemento de arriba en su centro; nada lo tapa;
- la página no cambia (cero mutaciones del DOM) mientras el mouse está sobre el checkbox.

Esa inspección no ve el cursor real del sistema, así que no reproduce ni descarta el parpadeo. Queda por explicar por qué el cursor real difiere del estilo calculado.

## Acceptance Criteria

- **BUG-01 — Pointer cursor:** WHILE the mouse is over the checkbox of a task card, the app shall display the pointing-hand cursor.
- **BUG-02 — Steady cursor:** WHILE the mouse stays over the checkbox of a task card, the app shall keep the cursor shape unchanged.
- **BUG-03 — Both columns:** The app shall meet BUG-01 and BUG-02 in the "Pendientes" column and in the "Completadas" column.
- **BUG-04 — Checkbox behavior kept:** WHEN the user clicks the checkbox of a task card, the app shall complete or reopen the `Task` as before the fix.
- **BUG-05 — Regression tests:** WHEN the test suite runs, new regression tests shall fail without the fix and pass across affected cases.
- **BUG-06 — Manual check:** WHEN the fix is built, the user shall confirm BUG-01, BUG-02, and BUG-03 by hand in Chrome.
- **BUG-07 — No-change proof:** IF the reproduction passes on current code, THEN the implementer shall record proof in `Notes` (superseding `BUG-01` to `BUG-06`).

## References

- parent — none
- epic — _bmad-output/epic-todo-app/epic-todo-app.md, sections Requirements (REQ-16, REQ-18) and Boundaries
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md, rows Task card and Checkbox, section Mouse
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md, component Checkbox
- story — _bmad-output/epic-todo-app/tickets/story-completar-y-reabrir.md, the story that built the checkbox

## Notes

- Decision: 2026-12-13 — El epic "TO-DO List Web App" está cerrado; el bug va suelto en `backlog/` y los archivos del epic quedan como están.
- Decision: 2026-12-13 — Datos de reproducción dados por el usuario: Chrome; parpadea el cursor, no el checkbox ni la tarjeta; solo al pasar el mouse, sin click; en las dos columnas.
- Decision: 2026-12-13 — Severidad P3 (cosmético) y riesgo bajo: el checkbox funciona; solo falla la señal visual del cursor. Confirmado por el usuario.
- Decision: 2026-12-13 — `hitl: true` por BUG-06. El epic deja fuera los tests en browser (AD-8), y ningún test automatizado ve el cursor real del sistema. Confirmado por el usuario.
- Decision: 2026-12-13 — BUG-05 cubre lo que un test sí puede comprobar, según la causa que se encuentre; el cursor real lo cubre BUG-06. Confirmado por el usuario.
- Open question: ¿por qué el cursor real parpadea si el estilo calculado es `cursor: pointer` y la página no cambia? Se responde al construir el fix.
- Open question: ¿el parpadeo aparece con el mouse quieto o solo al moverlo sobre el checkbox? Ajusta el paso 2 de la reproducción.
