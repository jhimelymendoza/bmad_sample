---
type: epic
title: "TO-DO List Web App"
okrs: ["OKR-1"]
invariants: ["INV-1", "INV-2", "INV-3"]
sources:
  - _bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md
companions:
  - _bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/ux-quick-todo-app.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html
  - _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md
after: []
refined: true
risk: medium
---

# TO-DO List Web App

## Description

Una web app de TO-DO para un solo usuario, en el navegador de su computadora: un tablero de dos columnas, "Pendientes" y "Completadas", donde el usuario captura, completa, reabre y borra `Task`. Es un proyecto hobby para aprender BMad Method; todo corre en local (monorepo Nx, Angular, NestJS, MongoDB). Journeys y reglas en el [PRD](prd-epic-todo-app/prd-epic-todo-app.md); pantalla en el [Quick UX](ux-quick-todo-app/ux-quick-todo-app.md); contrato técnico en el [documento de arquitectura](arch-epic-todo-app/arch-epic-todo-app.md).

## Outcome

El usuario captura, completa, reabre y borra sus `Task` en un tablero que corre en local, y el 100% de los acceptance criteria de las stories se cumple (OKR-1).

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | App funcionando: la app corre en local y se cumple el 100% de los acceptance criteria (AC) de las stories de este epic | 0% (el repo no tiene código) | — | 100% de los AC | — | Tests automatizados de backend y frontend que cubren cada AC; todos pasan en local. Se lee en el resultado del test run, en la terminal (REQ-26) | S1, S2, S3, S4 |

El PRD no define bandas: el único objetivo es 100%.

## Invariants

- **INV-1 — Valid title:** The system shall store only `Task` records with a `title` of 1 to 200 characters.
- **INV-2 — Persistence:** The system shall display only `Task` records stored in the database.
- **INV-3 — No authentication:** The system shall operate without user login.

## Requirements

**Lista**

- **REQ-01 — Show list:** WHEN the user opens the page, the app shall display every stored `Task`.
- **REQ-02 — Pending column:** The app shall display pending `Task` records in the left column, "Pendientes", ordered by creation date, newest first.
- **REQ-03 — Completed column:** The app shall display completed `Task` records in a column, "Completadas", to the right of the "Pendientes" column, ordered by completion date, most recent first.
- **REQ-04 — Empty message:** WHILE no `Task` exists, the app shall display the message "No hay tareas todavía".
- **REQ-05 — Loading indicator:** WHILE the `Task` list loads, the app shall display a loading indicator in place of the empty message.
- **REQ-06 — Same list after reload:** WHEN the user reloads the page, the app shall display the same `Task` records, states, and order as before the reload.
- **REQ-07 — No live sync:** The app shall refresh the `Task` list only on page load or after an action of the user in that tab.

**Agregar**

- **REQ-08 — Trim title:** WHEN the user presses Enter in the title field, the app shall remove leading and trailing spaces from the `title`.
- **REQ-09 — Create Task:** WHEN the user presses Enter with a trimmed `title` of 1 to 200 characters, the app shall create a pending `Task`.
- **REQ-10 — Clear field:** WHEN the app creates a `Task`, the app shall clear the title field and keep the cursor in the title field.
- **REQ-11 — Empty title:** IF the trimmed `title` is empty, THEN the app shall create no `Task` and display no error message.
- **REQ-12 — Title limit:** The title field shall accept at most 200 characters.
- **REQ-13 — Character counter:** The app shall display the count of typed characters against the limit, in the form "187/200".
- **REQ-14 — Duplicate titles:** The app shall accept a `Task` whose `title` equals the `title` of an existing `Task`.
- **REQ-15 — Backend validation:** IF a create request carries a `title` outside 1 to 200 characters, THEN the backend shall reject the request.

**Completar y reabrir**

- **REQ-16 — Complete Task:** WHEN the user checks the checkbox of a pending `Task`, the app shall store the completed state with the completion date.
- **REQ-17 — Strikethrough:** The app shall display the `title` of every completed `Task` with strikethrough.
- **REQ-18 — Reopen Task:** WHEN the user unchecks the checkbox of a completed `Task`, the app shall store the `Task` as pending.

**Borrar**

- **REQ-19 — Delete confirmation:** WHEN the user requests to delete a `Task`, the app shall display a confirmation prompt that states the deletion is permanent.
- **REQ-20 — Delete Task:** WHEN the user confirms the deletion, the app shall delete the `Task` permanently.
- **REQ-21 — Cancel deletion:** WHEN the user cancels the deletion, the app shall leave the `Task` unchanged.

**Fallas**

- **REQ-22 — Load failure:** IF the `Task` list fails to load, THEN the app shall display an error message with a retry button.
- **REQ-23 — Action failure message:** IF a create, complete, reopen, or delete action fails, THEN the app shall display an error message.
- **REQ-24 — List unchanged on failure:** IF a create, complete, reopen, or delete action fails, THEN the app shall leave the displayed list unchanged.
- **REQ-25 — Keep typed title:** IF a create action fails, THEN the app shall keep the typed `title` in the title field.

**Medición**

- **REQ-26 (OKR-1) — AC test coverage:** The test suite shall contain at least one automated backend or frontend test for every acceptance criterion of every story.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** | Setup + lista vacía: el monorepo corre en local; el tablero muestra el estado sin tareas, el de carga y el de falla de carga con reintento | REQ-04, REQ-05, REQ-22, REQ-26 | INV-3 | OKR-1 |
| **S2** | Capturar tareas y verlas en el tablero: Enter crea la `Task`, aparece en "Pendientes" y sobrevive a la recarga; validaciones del título y falla de creación | REQ-01, REQ-02, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14, REQ-15, REQ-23, REQ-24, REQ-25, REQ-26 | INV-1, INV-2 | OKR-1 |
| **S3** | Completar y reabrir: el checkbox mueve la `Task` entre columnas; las completadas van tachadas; fallas de completar y reabrir | REQ-03, REQ-16, REQ-17, REQ-18, REQ-23, REQ-24, REQ-26 | INV-2 | OKR-1 |
| **S4** | Borrar: borrado permanente con confirmación en la tarjeta, o cancelación; falla de borrar | REQ-19, REQ-20, REQ-21, REQ-23, REQ-24, REQ-26 | INV-2 | OKR-1 |

Las stories son las del [Chunky story slice map](prd-epic-todo-app/prd-epic-todo-app.md#chunky-story-slice-map) del PRD. Cobertura: 26 de 26 REQ, 1 de 1 medición de OKR, 3 de 3 INV.

## Done when

- `npm start` levanta `backend` en `:3000` y `ui` en `:4200`, y el usuario recorre UJ-1, UJ-2 y UJ-3 del PRD en el navegador de su computadora (OKR-1).
- `npm test` y `npm run test:backend:e2e` pasan en local (OKR-1, AD-8).
- Cada AC de las cuatro stories tiene uno o más tests automatizados, y el nombre de cada test lleva el id del AC que cubre (REQ-26).
- Tras recargar la página, el tablero muestra las mismas `Task`, con el mismo estado y el mismo orden (REQ-06, INV-2).
- El backend rechaza con `400` un `title` fuera de 1 a 200 caracteres, y ningún endpoint pide credenciales (INV-1, INV-3).
- `npm run test:coverage` pasa con el umbral de AD-10.

## Boundaries

- Non-goal: login y usuarios (INV-3).
- Non-goal: editar el `title` de una `Task`, fechas de vencimiento, categorías.
- Non-goal: mobile; la pantalla es solo para navegador de escritorio.
- Non-goal: deploy; la app corre solo en `localhost`.
- Non-goal: drag and drop; las tarjetas no se arrastran, ni entre columnas ni para reordenar.
- Non-goal: sincronización en vivo entre pestañas y control de concurrencia (REQ-07).
- Non-goal: actualización optimista; el tablero cambia cuando el backend confirma (AD-4).
- Non-goal: librería de componentes de UI y tema oscuro (AD-7, `DESIGN.md`).
- Non-goal: tests en browser y CI (AD-8).
- Non-goal: CQRS, domain events, value objects y una clase por use case en el backend (AD-1).

## References

- prd — _bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md, sections Journeys and flows, Requirements, Rules, edge cases and failure modes, Chunky story slice map
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/ux-quick-todo-app.md, section Key flow
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md, behavior contract of the screen
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md, visual tokens
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html, interactive mockup
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md, sections Story seam contracts, Data schema and migrations, Invariants and decisions (AD-1 to AD-11), Stack

## Notes

- Decision: 2026-12-13 — Proyecto hobby: el epic se deriva directo del PRD, sin ofertas de especialistas.
- Decision: 2026-12-13 — Las preguntas OQ-1 y OQ-2 del PRD y la pregunta del Quick UX sobre la librería de componentes quedan cerradas por AD-1, AD-6 y AD-7 del documento de arquitectura.
- Decision: 2026-12-13 — El corte en S1 a S4 se adopta tal cual del Chunky story slice map del PRD, con su matriz de cobertura.
- Decision: 2026-12-13 — Las stories forman una sola fila ordenada 1 → 2 → 3 → 4: las cuatro cambian el module `tasks`, el `TaskStore` y la task card. El PRD no fija orden entre S3 y S4; se elige completar antes que borrar.
- Decision: 2026-12-13 — `GET /api/tasks` se construye en S1, porque REQ-04, REQ-05 y REQ-22 lo necesitan. REQ-01 sigue siendo de S2, la primera story con `Task` guardadas para mostrar.
- Decision: 2026-12-13 — Los acceptance criteria de cada story llevan el id `AC-<story>.<n>`, para que el nombre de cada test lleve un id de AC único (PRD Instrumentation, AD-8).
- Decision: 2026-12-13 — Las piezas de UI entran por story así: S1 el marco del tablero, las columnas, las skeleton cards, los empty slots, el panel de falla de carga y los tokens de `DESIGN.md`; S2 el title field, el character counter, la task card solo con el `title` y el action error banner; S3 el checkbox, las tarjetas de "Completadas" y "Nada pendiente"; S4 el delete button y la delete confirmation. Confirmado por el usuario.
- Decision: 2026-12-13 — El umbral de coverage de AD-10 es un check de cierre del epic y de cada story, aunque el PRD no lo lista. Confirmado por el usuario.
- Decision: 2026-12-13 — MongoDB ya corre en `localhost:27017` cuando se construye o se testea una story; ninguna story necesita un paso manual. Si el driver no conecta, S1 frena y avisa al usuario. Confirmado por el usuario.
- Decision: 2026-12-13 — Riesgo medio para S1 (workspace Nx 24 nuevo en un repo existente, driver contra MongoDB 5.0) y bajo para S2 a S4. Confirmado por el usuario.
