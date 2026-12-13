---
id: 4
type: story
title: "Borrar"
parent: epic-todo-app
covers: [REQ-19, REQ-20, REQ-21, REQ-23, REQ-24, REQ-26]
okrs: [OKR-1]
invariants: [INV-2]
context: [_bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md, _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md, _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md, _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md, _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html]
after: [3]
refined: true
hitl: false
risk: low
---

# Borrar

## Description

El usuario borra una `Task` con confirmación de borrado permanente, o cancela, desde el delete button que esta story agrega a la task card de las stories 2 y 3. Incluye la falla de borrar.

## Requirements

- **AC-4.1 (UX) — Delete button on every card:** The app shall offer a delete button on every pending task card and every completed task card.
- **AC-4.2 (UX) — Delete button visibility:** WHILE the pointer is over a task card or the task card holds keyboard focus, the task card shall display its delete button.
- **AC-4.3 (REQ-19) — Confirmation in the card:** WHEN the user clicks the delete button, the task card shall replace its content with the delete confirmation.
- **AC-4.4 (REQ-19) — Confirmation text:** The delete confirmation shall display "¿Borrar “{title}”? Es permanente, no se puede deshacer." with the buttons "Borrar" and "Cancelar".
- **AC-4.5 (UX) — Focus on cancel:** WHEN the delete confirmation opens, the app shall place the focus on "Cancelar".
- **AC-4.6 (UX) — One confirmation at a time:** WHEN the user opens the delete confirmation of a second task card, the app shall close the delete confirmation of the first task card.
- **AC-4.7 (REQ-20) — Delete request:** WHEN the user clicks "Borrar", the app shall send `DELETE /api/tasks/:id`.
- **AC-4.8 (REQ-20) — Backend delete:** WHEN the backend receives a delete request for a stored `Task`, the backend shall respond `204` after it removes the `Task` from the database.
- **AC-4.9 (REQ-20) — Card removed:** WHEN the backend confirms a deletion, the app shall remove the task card from the board.
- **AC-4.10 (REQ-20, INV-2) — Deleted after reload:** WHEN the user reloads the page after a deletion, the app shall display no task card for the deleted `Task`.
- **AC-4.11 (REQ-21) — Cancel deletion:** WHEN the user clicks "Cancelar" or presses Escape, the app shall restore the task card and send no request.
- **AC-4.12 (UX) — One deletion at a time:** WHILE a delete request is in progress, the "Borrar" button of that task card shall ignore clicks.
- **AC-4.13 (REQ-23) — Delete failure message:** IF a delete action fails, THEN the app shall display "No se pudo borrar la tarea. Probá de nuevo." in the action error banner.
- **AC-4.14 (REQ-24) — Card kept on failure:** IF a delete action fails, THEN the app shall keep the task card on the board, in its column and position.
- **AC-4.15 (REQ-23) — Task not found:** IF a delete request names an unknown `Task` or an invalid `:id`, THEN the backend shall respond `404`.
- **AC-4.16 (UX) — Focus after cancel:** WHEN the user closes the delete confirmation with "Cancelar" or Escape, the app shall place the focus in the title field.
- **AC-4.17 (UX) — Focus after delete:** WHEN the backend confirms a deletion, the app shall place the focus in the title field.
- **AC-4.18 (UX) — Delete button name:** The delete button shall carry the accessible name "Borrar tarea".
- **AC-4.19 (UX) — No cancel during deletion:** WHILE a delete request is in progress, the app shall ignore "Cancelar" and Escape on that task card.
- **AC-4.20 (REQ-26, OKR-1) — AC test coverage:** The test suite shall contain one or more automated tests for each other AC of this story, with the AC id in each test name.

## Invariants & Boundaries

- Binding invariants: `INV-2` (Persistence)
- Binding decisions: `AD-1` (capas del module `tasks`), `AD-3` (contrato compartido), `AD-4` (sin actualización optimista), `AD-5` (estado en un solo lugar; la tarjeta en delete confirmation es estado visual local), `AD-6` (Mongoose solo en `infrastructure/`), `AD-7` (UI sin librería de componentes), `AD-8` (estrategia de tests), `AD-10` (coverage)
- Must not change: crear, completar y reabrir de las stories 2 y 3; el comportamiento del action error banner.
- Fuera de esta story: deshacer un borrado; una ventana modal de confirmación.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| AC-4.1, AC-4.2 | Una tarjeta pendiente y una completada; foco de teclado en cada una | Las dos tienen delete button, un `button` real; la visibilidad con mouse o foco queda en CSS (`:hover`, `:focus-within`) | Test de `ui` |
| AC-4.3, AC-4.4, AC-4.5 | Click en el delete button de "Comprar leche" | La tarjeta muestra "¿Borrar “Comprar leche”? Es permanente, no se puede deshacer.", "Borrar" y "Cancelar"; el foco está en "Cancelar"; no hay ventana modal | Test de `ui` |
| AC-4.6 | Con una confirmación abierta, click en el delete button de otra tarjeta | La primera tarjeta vuelve a su contenido; solo la segunda está en confirmación | Test de `ui` |
| AC-4.7, AC-4.9 | Click en "Borrar"; `DELETE /api/tasks/:id` responde `204` | La tarjeta desaparece; el contador de su columna baja en 1; ningún `GET /api/tasks` nuevo | Test de `ui` con HTTP simulado |
| AC-4.8, AC-4.10 | `DELETE /api/tasks/:id` sobre una `Task` guardada, y luego `GET /api/tasks` | `204` sin body; la `Task` no está en la lista ni en la collection `tasks` | Unit test y e2e test del backend |
| AC-4.11 | Click en "Cancelar"; y, en otra prueba, Escape | La tarjeta vuelve a su contenido; ningún request | Test de `ui` con HTTP simulado |
| AC-4.12 | Segundo click en "Borrar" con el request sin responder | Ningún request nuevo; la tarjeta sigue en el tablero (AD-4) | Test de `ui` con HTTP simulado |
| AC-4.13, AC-4.14 | `DELETE /api/tasks/:id` responde `404` o `500`, o hay error de red | Banner "No se pudo borrar la tarea. Probá de nuevo."; la tarjeta sigue en su columna y posición | Test de `ui` con HTTP simulado |
| AC-4.15 | `DELETE /api/tasks/:id` con un `:id` que no existe, y con `abc` | `404` en los dos casos | E2e test del backend |
| AC-1.1, AC-3.10 | Se borra la única `Task`; y, en otra prueba, la única pendiente con una completada | "No hay tareas todavía"; y "Nada pendiente" | Test de `ui` con HTTP simulado |
| AC-4.16, AC-4.17 | "Cancelar"; Escape; y un borrado que termina bien | En los tres casos el foco queda en el title field | Test de `ui` con HTTP simulado |
| AC-4.18 | Una task card | El delete button se encuentra por el nombre "Borrar tarea" (`aria-label`) | Test de `ui` |
| AC-4.19 | Click en "Cancelar", y Escape, con el `DELETE` sin responder | La tarjeta sigue en confirmación; al llegar el `204` la tarjeta desaparece | Test de `ui` con HTTP simulado |
| AC-4.20, AD-10 | `npm test`, `npm run test:backend:e2e` y `npm run test:coverage` | Los tres en verde; cada AC de esta story aparece en el nombre de uno o más tests | Lectura del test run en la terminal (PRD, Instrumentation) |

Verify: El usuario hace click en el delete button de "Comprar leche" y luego en "Borrar": la tarjeta desaparece y no vuelve tras recargar; con "Cancelar" la tarjeta queda como estaba.

## References

- parent — _bmad-output/epic-todo-app/epic-todo-app.md, section Requirements
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#component-patterns
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#state-patterns
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#microcopy
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#interaction-primitives
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#story-seam-contracts
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#invariants-and-decisions (AD-1, AD-3 to AD-8, AD-10)

## Notes

- Decision: 2026-12-13 — Tras una falla de borrado, la tarjeta vuelve a su contenido normal (checkbox, `title`, delete button). `EXPERIENCE.md` dice solo "la tarjeta queda como estaba". Confirmado por el usuario.
- Decision: 2026-12-13 — Con el `DELETE` sin responder, "Cancelar" y Escape quedan bloqueados hasta que llega la respuesta (decisión del usuario).
- Decision: 2026-12-13 — El delete button lleva el nombre accesible "Borrar tarea" (decisión del usuario; `EXPERIENCE.md` no lo lista).
- Decision: 2026-12-13 — Tras "Cancelar" o Escape, y tras un borrado exitoso, el foco va al title field (decisión del usuario; `EXPERIENCE.md` define el foco solo al abrir la confirmación).
