---
id: 2
type: story
title: "Capturar tareas y verlas en el tablero"
parent: epic-todo-app
covers: [REQ-01, REQ-02, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14, REQ-15, REQ-23, REQ-24, REQ-25, REQ-26]
okrs: [OKR-1]
invariants: [INV-1, INV-2]
context: [_bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md, _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md, _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md, _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md, _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html]
after: [1]
refined: true
hitl: false
risk: low
---

# Capturar tareas y verlas en el tablero

## Description

El usuario agrega `Task` con Enter sobre el tablero de la story 1 y las ve en la columna "Pendientes", con el orden y las validaciones del título; la lista sobrevive a la recarga. Incluye la falla de creación, y deja la task card y el action error banner que usan las stories 3 y 4.

## Requirements

- **AC-2.1 (REQ-01) — Show list:** WHEN the user opens the page, the app shall display one task card for every stored `Task`.
- **AC-2.2 (REQ-02) — Pending order:** The app shall display pending `Task` records in "Pendientes" ordered by `createdAt`, newest first.
- **AC-2.3 (REQ-06, INV-2) — Same list after reload:** WHEN the user reloads the page, the app shall display the same `Task` records in the same order.
- **AC-2.4 (REQ-07) — No live sync:** The app shall send `GET /api/tasks` only on page load and after a click on "Reintentar".
- **AC-2.5 (UX) — Focus on open:** WHEN the user opens the page, the app shall place the focus in the title field.
- **AC-2.6 (REQ-08) — Trim title:** WHEN the user presses Enter in the title field, the app shall send the `title` without leading and trailing spaces.
- **AC-2.7 (REQ-09) — Create request:** WHEN the user presses Enter with a trimmed `title` of 1 to 200 characters, the app shall send `POST /api/tasks`.
- **AC-2.8 (REQ-09) — Backend create:** WHEN the backend receives a trimmed `title` of 1 to 200 characters, the backend shall respond `201` with the `TaskDto` of the stored `Task`.
- **AC-2.9 (REQ-02) — New card first:** WHEN the backend confirms a creation, the app shall display the new `Task` as the first card of "Pendientes".
- **AC-2.10 (REQ-10) — Clear field:** WHEN the backend confirms a creation, the app shall clear the title field and keep the focus in the title field.
- **AC-2.11 (REQ-11) — Empty title:** IF the trimmed `title` is empty, THEN the app shall send no request and display no error message.
- **AC-2.12 (REQ-12) — Title limit:** The title field shall accept at most 200 characters.
- **AC-2.13 (REQ-13) — Character counter:** The app shall display the count of typed characters in the form "{n}/200", from "0/200".
- **AC-2.14 (UX) — Counter alert:** WHILE the title field holds 180 or more characters, the app shall display the character counter in the `danger` color.
- **AC-2.15 (REQ-14) — Duplicate titles:** WHEN the user creates a `Task` with the `title` of an existing `Task`, the app shall display both `Task` records.
- **AC-2.16 (REQ-15, INV-1) — Backend validation:** IF a create request carries a `title` outside 1 to 200 characters after trim, THEN the backend shall reject the request with `400`.
- **AC-2.17 (INV-1) — No invalid record:** IF the backend rejects a create request, THEN the backend shall store no `Task`.
- **AC-2.18 (REQ-23) — Create failure message:** IF a create action fails, THEN the app shall display "No se pudo agregar la tarea. Probá de nuevo." in the action error banner.
- **AC-2.19 (REQ-24) — List unchanged on failure:** IF a create action fails, THEN the app shall leave the displayed list unchanged.
- **AC-2.20 (REQ-25) — Keep typed title:** IF a create action fails, THEN the app shall keep the typed `title` in the title field, with focus.
- **AC-2.21 (UX) — Close banner:** WHEN the user clicks "×" on the action error banner, the app shall hide the action error banner.
- **AC-2.22 (UX) — Banner clears on success:** WHEN an action succeeds, the app shall hide the action error banner.
- **AC-2.23 (UX) — No create while loading:** WHILE the `Task` list loads, the app shall ignore Enter in the title field.
- **AC-2.24 (UX) — One creation at a time:** WHILE a create request is in progress, the app shall ignore Enter in the title field.
- **AC-2.25 (UX) — Placeholder:** The title field shall display the placeholder "¿Qué hay que hacer?".
- **AC-2.26 (UX) — Help text:** The app shall display "Enter para agregar" below the title field.
- **AC-2.27 (UX) — Banner role:** The action error banner shall carry `role="alert"`.
- **AC-2.28 (REQ-15) — Missing title:** IF a create request carries no `title`, THEN the backend shall reject the request with `400`.
- **AC-2.29 (UX) — Close button name:** The "×" button of the action error banner shall carry the accessible name "Cerrar".
- **AC-2.30 (REQ-26, OKR-1) — AC test coverage:** The test suite shall contain one or more automated tests for each other AC of this story, with the AC id in each test name.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Valid title), `INV-2` (Persistence)
- Binding decisions: `AD-1` (capas del module `tasks`), `AD-2` (el `title` se valida en `domain/`), `AD-3` (contrato compartido), `AD-4` (sin actualización optimista), `AD-5` (estado en un solo lugar), `AD-6` (Mongoose solo en `infrastructure/`), `AD-7` (UI sin librería de componentes), `AD-8` (estrategia de tests), `AD-10` (coverage)
- Must not change: los estados sin tareas, de carga y de falla de carga de la story 1; el contrato de `GET /api/tasks`.
- Fuera de esta story: el checkbox (story 3) y el delete button (story 4). La task card muestra solo el `title`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| AC-2.1, AC-2.2 | `GET /api/tasks` devuelve tres `Task` pendientes con `createdAt` distintos, en cualquier orden | Tres task cards en "Pendientes", de la más nueva a la más vieja; contador en 3 | Test de `ui` con HTTP simulado |
| AC-2.3 | Se crean dos `Task` y se vuelve a pedir `GET /api/tasks` | Las mismas dos `Task`, con los mismos `id`, `title` y `createdAt` | E2e test del backend; test de `ui` |
| AC-2.4 | Una creación termina bien | Ningún `GET /api/tasks` nuevo; el tablero usa el `TaskDto` de la respuesta | Test de `ui` con HTTP simulado |
| AC-2.5, AC-2.6, AC-2.7, AC-2.9, AC-2.10 | "  Comprar leche  " + Enter; `POST /api/tasks` responde `201` | Request con `title` "Comprar leche"; la tarjeta es la primera de "Pendientes"; campo vacío y con foco | Test de `ui` con HTTP simulado |
| AC-2.8 | `POST /api/tasks` con `{ "title": "  Comprar leche  " }` | `201` con `title` "Comprar leche", `completed` false, `completedAt` null, `createdAt` en ISO 8601. Un `title` de 200 caracteres, y uno de 200 con espacios alrededor, también dan `201` | Unit test y e2e test del backend |
| AC-2.11 | Enter con el campo vacío, y con "   " | Ningún request; sin banner; el tablero no cambia | Test de `ui` |
| AC-2.12, AC-2.13, AC-2.14 | Se escriben 13, 180 y 201 caracteres | "13/200"; "180/200" con la clase o el token de `danger`; el campo tiene `maxlength` 200 y muestra "200/200" | Test de `ui` |
| AC-2.15 | Dos creaciones con el `title` "Comprar leche" | Dos task cards con el mismo `title` | Test de `ui`; e2e test del backend |
| AC-2.16, AC-2.17 | `POST /api/tasks` con `title` "", "   " y uno de 201 caracteres | `400` en los tres casos; la collection `tasks` no gana documentos | Unit test y e2e test del backend |
| AC-2.18, AC-2.19, AC-2.20 | "Comprar leche" + Enter; `POST /api/tasks` responde `400` o `500`, o hay error de red | Banner "No se pudo agregar la tarea. Probá de nuevo."; tablero igual; "Comprar leche" sigue en el campo, con foco | Test de `ui` con HTTP simulado |
| AC-2.21, AC-2.22 | Con el banner visible: click en "×"; o una creación que termina bien | El banner desaparece | Test de `ui` |
| AC-2.23, AC-2.24 | Enter durante la carga inicial; segundo Enter con un `POST /api/tasks` sin responder | Ningún request nuevo. Con el `POST /api/tasks` sin responder, no hay tarjeta nueva y el texto sigue en el campo (AD-4) | Test de `ui` con HTTP simulado |
| AC-2.25, AC-2.26, AC-2.27 | Se abre la página; luego falla una creación | Placeholder "¿Qué hay que hacer?"; "Enter para agregar" bajo el campo; el title field es el primer elemento de "Pendientes"; no hay botón "Agregar"; el banner tiene `role="alert"` | Test de `ui` |
| AC-2.28 | `POST /api/tasks` con body `{}` | `400`; la collection `tasks` no gana documentos | Unit test y e2e test del backend |
| AC-2.29 | Banner visible | El botón "×" se encuentra por el nombre "Cerrar" (`aria-label`) | Test de `ui` |
| AC-2.30, AD-10 | `npm test`, `npm run test:backend:e2e` y `npm run test:coverage` | Los tres en verde; cada AC de esta story aparece en el nombre de uno o más tests | Lectura del test run en la terminal (PRD, Instrumentation) |

Verify: El usuario escribe "Comprar leche" y presiona Enter: aparece como primera tarjeta de "Pendientes", el campo queda vacío y con foco, y tras recargar la tarjeta sigue ahí.

## References

- parent — _bmad-output/epic-todo-app/epic-todo-app.md, section Requirements
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#layout
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#component-patterns
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#state-patterns
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#microcopy
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#interaction-primitives
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#key-flows
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#story-seam-contracts
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#data-schema-and-migrations
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#component-and-state-flows
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#invariants-and-decisions (AD-1 to AD-8, AD-10)

## Notes

- Decision: 2026-12-13 — En esta story la task card muestra solo el `title`; el checkbox llega con la story 3 y el delete button con la story 4. Confirmado por el usuario.
- Decision: 2026-12-13 — Un `POST /api/tasks` sin `title` responde `400` (decisión del usuario; el documento de arquitectura define solo el largo).
- Decision: 2026-12-13 — El `title` llega siempre como texto. Un `title` de solo dígitos, por ejemplo "5", es un `title` válido y crea la `Task` (decisión del usuario).
- Decision: 2026-12-13 — Nombres accesibles de los controles sin texto (decisión del usuario; `EXPERIENCE.md` no los lista): "Cerrar" para la "×" del banner; "Completar: {title}" y "Reabrir: {title}" para el checkbox (story 3); "Borrar tarea" para el delete button (story 4).
- Story 1 declaró en apps/ui/src/styles.scss solo los tokens de components que usa. Los de task-card, title-field y error-banner de DESIGN.md se declaran en ese mismo archivo, no en cada component. El backend escucha en :3001 (no :3000).
