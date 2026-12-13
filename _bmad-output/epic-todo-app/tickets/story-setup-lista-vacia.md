---
id: 1
type: story
title: "Setup + lista vacía"
parent: epic-todo-app
covers: [REQ-04, REQ-05, REQ-22, REQ-26]
okrs: [OKR-1]
invariants: [INV-3]
context: [_bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md, _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md, _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md, _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md, _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html]
after: []
refined: true
hitl: false
risk: medium
---

# Setup + lista vacía

## Description

El monorepo (Nx, Angular, NestJS, MongoDB) corre en local y deja el workspace, el tablero y `GET /api/tasks` que usan las stories 2 a 4. El usuario abre la página y ve "No hay tareas todavía", con indicador de carga y con mensaje de error y reintento si la lista no carga.

## Requirements

- **AC-1.1 (REQ-04) — Empty message:** WHILE no `Task` exists, the app shall display "No hay tareas todavía" in the "Pendientes" column.
- **AC-1.2 (UX) — Empty completed column:** WHILE the `Task` list is loaded and no completed `Task` exists, the app shall display "Lo que completes aparece acá" in the "Completadas" column.
- **AC-1.3 (REQ-05) — Loading indicator:** WHILE the `Task` list loads, the app shall display two skeleton cards in "Pendientes" and one skeleton card in "Completadas".
- **AC-1.4 (REQ-05) — No empty message while loading:** WHILE the `Task` list loads, the app shall hide the message "No hay tareas todavía".
- **AC-1.5 (REQ-22) — Load failure:** IF the `GET /api/tasks` request fails, THEN the app shall display "No se pudo cargar la lista." with a "Reintentar" button.
- **AC-1.6 (REQ-22) — Failure panel placement:** WHILE the load failure panel is visible, the app shall hide the two columns.
- **AC-1.7 (REQ-22) — Retry:** WHEN the user clicks "Reintentar", the app shall send `GET /api/tasks` again from the loading state.
- **AC-1.8 (UX) — Board frame:** The app shall display the page title "Tareas" above the columns "Pendientes", on the left, and "Completadas", on the right.
- **AC-1.9 (UX) — Column counter:** WHILE the `Task` list is loaded, each column shall display the count of its `Task` records.
- **AC-1.10 (INV-3) — List endpoint without login:** WHEN a client sends `GET /api/tasks` without credentials, the backend shall respond `200` with a `TaskDto[]` body.
- **AC-1.11 (UX) — No counter while loading:** WHILE the `Task` list loads, each column shall display an empty counter.
- **AC-1.12 (REQ-26, OKR-1) — AC test coverage:** The test suite shall contain one or more automated tests for each other AC of this story, with the AC id in each test name.

## Invariants & Boundaries

- Binding invariants: `INV-3` (No authentication)
- Binding decisions: `AD-1` (capas del module `tasks`), `AD-3` (contrato compartido), `AD-5` (estado en un solo lugar), `AD-6` (Mongoose), `AD-7` (UI sin librería de componentes), `AD-8` (estrategia de tests), `AD-9` (proyectos Nx y scripts), `AD-10` (coverage), `AD-11` (generators de Nx)
- Setup incluido en esta story: el workspace Nx con los proyectos `backend`, `ui`, `task-contract` y el de e2e tests del backend; los diez scripts de AD-9; los tokens de `DESIGN.md` como CSS custom properties globales; la conexión a MongoDB por `MONGODB_URI`.
- Must not change: los documentos de `_bmad-output/` y el tooling de BMad que ya están en el repo.
- Fuera de esta story: el title field, el character counter, las task cards y el action error banner (story 2).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| AC-1.1, AC-1.2, AC-1.9 | `GET /api/tasks` responde `200` con `[]` | "No hay tareas todavía" en "Pendientes", "Lo que completes aparece acá" en "Completadas", contadores en 0 | Test de `ui` con HTTP simulado |
| AC-1.3, AC-1.4, AC-1.11 | `GET /api/tasks` todavía sin respuesta | Dos skeleton cards en "Pendientes", una en "Completadas", contadores vacíos, sin "No hay tareas todavía" ni "Lo que completes aparece acá" | Test de `ui` con HTTP simulado |
| AC-1.5, AC-1.6 | `GET /api/tasks` responde `500`, o hay error de red | Panel "No se pudo cargar la lista." con "Reintentar"; las dos columnas no se muestran | Test de `ui` con HTTP simulado |
| AC-1.7 | Click en "Reintentar"; el segundo `GET /api/tasks` responde `200` con `[]` | Skeleton cards y luego el estado sin tareas | Test de `ui` con HTTP simulado |
| AC-1.8 | Se abre la página | Título "Tareas"; en el DOM, la columna "Pendientes" va antes que "Completadas"; ningún paso de login | Test de `ui` |
| AC-1.10 | `GET /api/tasks` sin headers de credenciales, con la collection `tasks` de `todo_app_test` vacía | `200` con `[]` | E2e test del backend contra el MongoDB local |
| AC-1.12 | `npm test` y `npm run test:backend:e2e` | Los dos en verde; cada AC de esta story aparece en el nombre de uno o más tests | Lectura del test run en la terminal (PRD, Instrumentation) |
| AD-8 | `npm test` con MongoDB detenido; `npm run test:backend:e2e` con una `Task` guardada en `todo_app` | `npm test` pasa sin MongoDB; los e2e tests usan `todo_app_test`, vacían `tasks` antes de cada test y dejan `todo_app` igual | Terminal |
| AD-9 | `npm start`, y cada uno de los otros nueve scripts | `backend` responde en `:3000` y `ui` en `:4200`; `/api` de `:4200` llega al backend; los diez scripts existen y corren | Terminal y navegador |
| Data schema | `backend` arranca sin la variable `MONGODB_URI` | Se conecta a `mongodb://localhost:27017/todo_app` | Terminal |
| AD-10 | `npm run test:coverage` | Pasa: statements, branches, functions y lines sobre 90% en `backend` y en `ui` | Terminal |

Verify: Con `npm start` y la database vacía, la página en `localhost:4200` muestra "No hay tareas todavía"; con el backend apagado muestra "No se pudo cargar la lista." y "Reintentar" vuelve a cargar.

## References

- parent — _bmad-output/epic-todo-app/epic-todo-app.md, section Requirements
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#layout
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#component-patterns
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#state-patterns
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md#microcopy
- design — _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#story-seam-contracts
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#data-schema-and-migrations
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#component-and-state-flows
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#invariants-and-decisions (AD-1, AD-3, AD-5 to AD-11)
- architecture — _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md#stack

## Notes

- Decision: 2026-12-13 — MongoDB ya corre en `localhost:27017`. Si el driver `mongodb` no conecta con MongoDB 5.0, el builder frena y avisa al usuario (documento de arquitectura, Spine impact and deferred). Confirmado por el usuario.
- Decision: 2026-12-13 — Riesgo medio, por el workspace Nx 24 nuevo sobre un repo existente y por el driver contra MongoDB 5.0. Confirmado por el usuario.
- Decision: 2026-12-13 — Si un generator de Nx propone una versión distinta a la de la tabla Stack, el builder usa la del generator y actualiza la tabla (regla del documento de arquitectura).
