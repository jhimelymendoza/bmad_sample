---
id: 3
type: story
title: "Completar y reabrir"
parent: epic-todo-app
covers: [REQ-03, REQ-16, REQ-17, REQ-18, REQ-23, REQ-24, REQ-26]
okrs: [OKR-1]
invariants: [INV-2]
context: [_bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md, _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md, _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md, _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md, _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html]
after: [2]
refined: true
hitl: false
risk: low
---

# Completar y reabrir

## Description

El usuario marca y desmarca el checkbox que esta story agrega a la task card; las completadas se ven tachadas en la columna "Completadas", a la derecha de "Pendientes", con el orden definido. Incluye las fallas de completar y reabrir, sobre el action error banner de la story 2.

## Requirements

- **AC-3.1 (REQ-16) — Complete request:** WHEN the user checks the checkbox of a pending `Task`, the app shall send `POST /api/tasks/:id/complete`.
- **AC-3.2 (REQ-16) — Backend complete:** WHEN the backend receives a complete request for a pending `Task`, the backend shall respond `200` with a `TaskDto` that carries the stored completion date.
- **AC-3.3 (REQ-03) — Completed column:** WHEN the backend confirms a completion, the app shall display the `Task` as the first card of "Completadas".
- **AC-3.4 (REQ-03) — Completed order:** The app shall display completed `Task` records in "Completadas" ordered by `completedAt`, most recent first.
- **AC-3.5 (REQ-17) — Strikethrough:** The app shall display the `title` of every completed `Task` with strikethrough.
- **AC-3.6 (REQ-18) — Reopen request:** WHEN the user unchecks the checkbox of a completed `Task`, the app shall send `POST /api/tasks/:id/reopen`.
- **AC-3.7 (REQ-18) — Backend reopen:** WHEN the backend receives a reopen request for a completed `Task`, the backend shall respond `200` with a `TaskDto` whose `completedAt` is null.
- **AC-3.8 (REQ-18, REQ-02) — Back to original place:** WHEN the backend confirms a reopen, the app shall display the `Task` in "Pendientes" at the position that its `createdAt` gives.
- **AC-3.9 (REQ-06, INV-2) — State after reload:** WHEN the user reloads the page, the app shall display every `Task` in the same column and position.
- **AC-3.10 (UX) — Empty pending column:** WHILE one or more `Task` records exist and every stored `Task` is completed, the app shall display "Nada pendiente" in the "Pendientes" column.
- **AC-3.11 (UX) — One action per checkbox:** WHILE a complete or reopen request is in progress, the checkbox of that `Task` shall ignore clicks.
- **AC-3.12 (REQ-23) — Complete failure message:** IF a complete action fails, THEN the app shall display "No se pudo completar la tarea. Probá de nuevo." in the action error banner.
- **AC-3.13 (REQ-23) — Reopen failure message:** IF a reopen action fails, THEN the app shall display "No se pudo reabrir la tarea. Probá de nuevo." in the action error banner.
- **AC-3.14 (REQ-24) — Card unchanged on failure:** IF a complete or reopen action fails, THEN the app shall leave the task card in its column, with its checkbox state unchanged.
- **AC-3.15 (Seam) — Repeated complete:** WHEN the backend receives a complete request for a completed `Task`, the backend shall respond `200` with the original `completedAt`.
- **AC-3.16 (Seam) — Repeated reopen:** WHEN the backend receives a reopen request for a pending `Task`, the backend shall respond `200` with the unchanged `TaskDto`.
- **AC-3.17 (REQ-23) — Task not found:** IF a complete or reopen request names an unknown `Task` or an invalid `:id`, THEN the backend shall respond `404`.
- **AC-3.18 (UX) — Real checkbox:** The task card shall render the checkbox as a native checkbox input.
- **AC-3.19 (UX) — Pending checkbox name:** The checkbox of a pending `Task` shall carry the accessible name "Completar: {title}".
- **AC-3.20 (UX) — Completed checkbox name:** The checkbox of a completed `Task` shall carry the accessible name "Reabrir: {title}".
- **AC-3.21 (REQ-26, OKR-1) — AC test coverage:** The test suite shall contain one or more automated tests for each other AC of this story, with the AC id in each test name.

## Invariants & Boundaries

- Binding invariants: `INV-2` (Persistence)
- Binding decisions: `AD-1` (capas del module `tasks`), `AD-3` (contrato compartido), `AD-4` (sin actualización optimista), `AD-5` (estado en un solo lugar), `AD-6` (Mongoose solo en `infrastructure/`), `AD-7` (UI sin librería de componentes), `AD-8` (estrategia de tests), `AD-10` (coverage)
- Must not change: la creación de `Task`, el orden de "Pendientes" y el comportamiento del action error banner de la story 2; los estados de la story 1.
- Fuera de esta story: el delete button (story 4); arrastrar tarjetas entre columnas.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| AC-3.1, AC-3.3, AC-3.5 | Click en el checkbox de "Comprar leche", pendiente; `POST /api/tasks/:id/complete` responde `200` | La tarjeta pasa al inicio de "Completadas", con la clase o el elemento de tachado; los dos contadores cambian; ningún `GET /api/tasks` nuevo | Test de `ui` con HTTP simulado |
| AC-3.2 | `POST /api/tasks/:id/complete` sobre una `Task` pendiente | `200` con `completed` true y `completedAt` en ISO 8601; el documento guarda `completedAt` | Unit test y e2e test del backend |
| AC-3.4 | Tres `Task` completadas con `completedAt` distintos | "Completadas" las muestra de la completada más reciente a la más antigua | Test de `ui` con HTTP simulado |
| AC-3.6, AC-3.8 | Click en el checkbox de una `Task` completada cuyo `createdAt` cae entre dos pendientes | La tarjeta vuelve a "Pendientes", sin tachar, entre esas dos | Test de `ui` con HTTP simulado |
| AC-3.7 | `POST /api/tasks/:id/reopen` sobre una `Task` completada | `200` con `completed` false y `completedAt` null | Unit test y e2e test del backend |
| AC-3.9 | Se completa una `Task` y se vuelve a pedir `GET /api/tasks` | La `Task` vuelve con `completed` true y el mismo `completedAt` | E2e test del backend; test de `ui` |
| AC-3.10 | `GET /api/tasks` devuelve solo `Task` completadas | "Nada pendiente" en "Pendientes" | Test de `ui` con HTTP simulado |
| AC-3.11 | Segundo click en el checkbox con el request sin responder | Ningún request nuevo; la tarjeta sigue en su columna y los contadores no cambian (AD-4) | Test de `ui` con HTTP simulado |
| AC-3.12, AC-3.13, AC-3.14 | Completar o reabrir responde `404` o `500`, o hay error de red | Banner con el texto de la acción; la tarjeta sigue en su columna con el checkbox como estaba. Tras una falla de crear y luego una de completar, el banner muestra solo el texto de completar | Test de `ui` con HTTP simulado |
| AC-3.15, AC-3.16 | Completar una `Task` ya completada; reabrir una `Task` pendiente | `200`; el `completedAt` original se conserva; la pendiente vuelve sin cambios | Unit test y e2e test del backend |
| AC-3.17 | Completar y reabrir con un `:id` que no existe, y con `abc` | `404` en los cuatro casos | E2e test del backend |
| AC-3.18 | Tarjeta con foco en el checkbox; tecla Espacio | El checkbox es un `input` de tipo `checkbox` (no el `button` del mockup); Espacio envía el request | Test de `ui` |
| AC-3.19, AC-3.20 | "Comprar leche" pendiente; y completada | El checkbox se encuentra por "Completar: Comprar leche"; y por "Reabrir: Comprar leche" | Test de `ui` |
| AC-3.21, AD-10 | `npm test`, `npm run test:backend:e2e` y `npm run test:coverage` | Los tres en verde; cada AC de esta story aparece en el nombre de uno o más tests | Lectura del test run en la terminal (PRD, Instrumentation) |

Verify: El usuario marca el checkbox de "Comprar leche": pasa tachada al inicio de "Completadas"; lo desmarca y vuelve a su lugar en "Pendientes"; tras recargar, cada `Task` conserva su columna y su posición.

## References

- parent — _bmad-output/epic-todo-app/epic-todo-app.md, section Requirements
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#component-patterns
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#state-patterns
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#microcopy
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#interaction-primitives
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#story-seam-contracts
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#component-and-state-flows
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#invariants-and-decisions (AD-1, AD-3 to AD-8, AD-10)

## Notes

- Decision: 2026-12-13 — El checkbox lleva el nombre accesible "Completar: {title}" si la `Task` está pendiente y "Reabrir: {title}" si está completada (decisión del usuario; `EXPERIENCE.md` no lo lista).
