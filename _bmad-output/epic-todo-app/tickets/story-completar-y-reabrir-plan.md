---
title: 'Completar y reabrir'
type: feature
ticket: '3'
created: '2026-12-13'
status: built
baseline_revision: '4995c3e96685c412e7fd041deeb882c57077df27'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md
  - _bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/mockups/tablero.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-03, REQ-16, REQ-17, REQ-18, REQ-23, REQ-24, REQ-26, INV-2, OKR-1

**Problem:** El tablero muestra solo las pendientes: el usuario no puede completar una `Task` ni reabrirla, y "Completadas" nunca dibuja tarjetas.

**Approach:** Agregar `POST /api/tasks/:id/complete` y `POST /api/tasks/:id/reopen`, con las reglas en `domain/`, y en la task card un checkbox nativo. El `TaskStore` reemplaza la `Task` con el `TaskDto` de la respuesta, sin actualización optimista; "Completadas" dibuja sus tarjetas tachadas.

## Boundaries & Constraints

**Always:**
- INV-2 — Persistence: la tarjeta cambia de columna solo con una respuesta `2xx` (AD-4); ante una falla, la lista y el checkbox quedan igual.
- AD-1, AD-3, AD-4, AD-5, AD-6, AD-7, AD-8, AD-10 del documento de arquitectura.
- Textos exactos de `EXPERIENCE.md#microcopy`. Los tokens de checkbox de `DESIGN.md` se declaran en `apps/ui/src/styles.scss`.
- El checkbox es un `input` de tipo `checkbox`, no el `button` del mockup; su nombre accesible es "Completar: {title}" o "Reabrir: {title}".
- Completar y reabrir son idempotentes en el backend; un `:id` desconocido o con formato inválido da `404`.
- Cada test lleva en su nombre el id del AC que cubre.

**Never:**
- Delete button y delete confirmation (story 4). Arrastrar tarjetas.
- Cambiar la creación de `Task`, el orden de "Pendientes", el comportamiento del action error banner de la story 2 o los estados de la story 1.
- Actualización optimista, spinner, un `GET /api/tasks` después de completar o reabrir.
- Librería de componentes, tests en browser, escribir en `todo_app` desde un test.
- Escribir en archivos de ticket o en otros documentos de `_bmad-output/`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| AC-3.1, AC-3.3, AC-3.5 (REQ-16, REQ-03, REQ-17) | Completar | Click en el checkbox de "Comprar leche", pendiente; `POST /api/tasks/:id/complete` → `200` | Un solo request; la tarjeta es la primera de "Completadas", tachada; los dos contadores cambian; ningún `GET /api/tasks` | No error expected |
| AC-3.2 (REQ-16) | Backend completa | `POST /api/tasks/:id/complete` sobre una pendiente | `200` con `completed` true y `completedAt` ISO 8601; el documento guarda `completedAt` | — |
| AC-3.4 (REQ-03) | Orden de completadas | Tres completadas con `completedAt` distintos | De la completada más reciente a la más antigua | — |
| AC-3.6, AC-3.8 (REQ-18) | Reabrir | Click en el checkbox de una completada cuyo `createdAt` cae entre dos pendientes; `POST /api/tasks/:id/reopen` → `200` | La tarjeta vuelve a "Pendientes", sin tachar, entre esas dos | No error expected |
| AC-3.7 (REQ-18) | Backend reabre | `POST /api/tasks/:id/reopen` sobre una completada | `200` con `completed` false y `completedAt` null | — |
| AC-3.9 (INV-2) | Recarga | Se completa una `Task` y se vuelve a pedir `GET /api/tasks` | La `Task` vuelve con `completed` true y el mismo `completedAt`; cada tarjeta en la misma columna y posición | — |
| AC-3.10 (REQ-03) | Solo completadas | `GET /api/tasks` devuelve solo completadas | "Nada pendiente" en "Pendientes"; no "No hay tareas todavía" | — |
| AC-3.11 | Acción en curso | Segundo click en el checkbox con el request sin responder | Ningún request nuevo; tarjeta y contadores igual | — |
| AC-3.12, AC-3.13, AC-3.14 (REQ-23, REQ-24) | Falla | Completar o reabrir → `404`, `500` o error de red | Banner "No se pudo completar la tarea. Probá de nuevo." o "No se pudo reabrir la tarea. Probá de nuevo."; la tarjeta sigue en su columna con el checkbox como estaba. Tras una falla de crear y luego una de completar, el banner muestra solo el texto de completar | El frontend no lee el body del error |
| AC-3.15, AC-3.16 | Repetidos | Completar una completada; reabrir una pendiente | `200`; se conserva el `completedAt` original; la pendiente vuelve sin cambios | — |
| AC-3.17 (REQ-23) | No existe | Completar y reabrir con un `:id` que no existe, y con `abc` | `404` en los cuatro casos | `TaskNotFoundError` → `404` |
| AC-3.18 | Checkbox real | Foco en el checkbox; Espacio | `input` de tipo `checkbox`; Espacio envía el request | — |
| AC-3.19, AC-3.20 | Nombre accesible | "Comprar leche" pendiente; y completada | "Completar: Comprar leche"; "Reabrir: Comprar leche" | — |

</frozen-after-approval>

## Code Map

- `libs/task-contract/src/index.ts` -- `TaskDto` ya trae `completed` y `completedAt`. No cambia.
- `apps/backend/src/tasks/domain/task.ts` -- `Task` inmutable (`readonly`), getter `completed`, `Task.create`. Sin `complete` ni `reopen`.
- `apps/backend/src/tasks/domain/task.repository.ts` -- `findAll()` y `add(title)`. Falta buscar por id y guardar un cambio.
- `apps/backend/src/tasks/domain/invalid-title.error.ts` -- patrón a copiar para el error de "no existe".
- `apps/backend/src/tasks/application/tasks.service.ts` -- clase plana (AD-1); `list()` y `create()`.
- `apps/backend/src/tasks/infrastructure/tasks.controller.ts` -- `toTaskDto` se reusa; `create` traduce el error de dominio con `try/catch`. `@Post()` de NestJS responde `201` por default: los endpoints nuevos necesitan `@HttpCode(200)`.
- `apps/backend/src/tasks/infrastructure/mongoose-task.repository.ts` -- `toTask(record)` se reusa. Un id que no es `ObjectId` hace lanzar `CastError` a Mongoose: validar con `Types.ObjectId.isValid` antes de consultar. `task.schema.ts` ya tiene `completedAt` y `timestamps`; no cambia.
- `apps/backend/src/tasks/testing/in-memory-task.repository.ts` -- repository falso; hay que sumarle los métodos nuevos.
- `apps/backend/src/tasks/infrastructure/tasks.module.spec.ts` -- levanta el module por HTTP con el repository en memoria: sirve para `200` y `404` reales.
- `apps/backend-e2e/src/backend/tasks.spec.ts`, `src/support/tasks-collection.ts` -- `clearTasks()`, `insertTasks(SeedTask[])` (siembra completadas y devuelve ids), `countTasks()`. axios rechaza un `404` salvo con `validateStatus`.
- `apps/ui/src/app/task-api.ts` -- `list()` y `create()`.
- `apps/ui/src/app/task-store.ts` -- `pending` y `completed` ya ordenadas (`completed` por `completedAt` descendente); `_actionError`, `CREATE_ERROR`; `create()` es el patrón de acción (AD-4).
- `apps/ui/src/app/task-card.ts`, `task-card.scss` -- solo `<span class="title">`; host `flex` con `align-items: flex-start`. No inyecta el `TaskStore` (el `TitleField` sí lo hace).
- `apps/ui/src/app/app.html` -- "Pendientes": `@else if (store.tasks().length === 0)` muestra "No hay tareas todavía"; "Completadas" no dibuja tarjetas.
- `apps/ui/src/app/app.spec.ts` -- helpers `column()`, `counter()`, `emptySlot()`, `respond()`, `task()`. El test "AC-2.1: la task card muestra solo el title, sin checkbox ni delete button" se rompe con el checkbox. AC-2.3 muestra cómo simular una recarga con un `TaskStore` nuevo.
- `apps/ui/src/styles.scss` -- `--task-card-title-done` ya existe; faltan los tokens de checkbox.
- Coverage: umbral `90.01` en `apps/backend/jest.config.cts` y `apps/ui/project.json`; `MongooseTaskRepository` queda fuera y lo cubren los e2e.

## Tasks & Acceptance

**Execution:**
- [x] `apps/backend/src/tasks/domain/task.ts`, `apps/backend/src/tasks/domain/task-not-found.error.ts` -- `complete(now)` y `reopen()`, que devuelven una `Task` nueva o la misma si no hay cambio; `TaskNotFoundError` -- AC-3.15, AC-3.16, AD-1.
- [x] `apps/backend/src/tasks/domain/task.repository.ts`, `apps/backend/src/tasks/testing/in-memory-task.repository.ts` -- `findById(id)` (null si no existe) y `save(task)` que persiste `completedAt` -- AD-1.
- [x] `apps/backend/src/tasks/application/tasks.service.ts` -- `complete(id)` y `reopen(id)`: buscan, lanzan `TaskNotFoundError`, aplican la regla de `Task` y guardan solo si cambió -- AC-3.2, AC-3.7.
- [x] `apps/backend/src/tasks/infrastructure/mongoose-task.repository.ts` -- `findById` (null con un id inválido) y `save` -- AC-3.17, AD-6.
- [x] `apps/backend/src/tasks/infrastructure/tasks.controller.ts` -- `@Post(':id/complete')` y `@Post(':id/reopen')` con `@HttpCode(200)`; `TaskNotFoundError` → `NotFoundException` -- AC-3.2, AC-3.7, AC-3.17.
- [x] `apps/backend/src/tasks/**/*.spec.ts` -- unit tests de `Task`, `TasksService`, `TasksController` y `TasksModule` por HTTP -- AC-3.2, AC-3.7, AC-3.15, AC-3.16, AC-3.17.
- [x] `apps/backend-e2e/src/backend/tasks.spec.ts` -- e2e de los dos endpoints: completar, reabrir, repetidos, `404` con id inexistente y con `abc`, y completar + `GET` -- AC-3.2, AC-3.7, AC-3.9, AC-3.15, AC-3.16, AC-3.17.
- [x] `apps/ui/src/app/task-api.ts` -- `complete(id)` y `reopen(id)`, `POST` sin body -- AD-5.
- [x] `apps/ui/src/app/task-store.ts` -- `complete(id)` y `reopen(id)`; ids con acción en curso; reemplazo de la `Task` con la respuesta; `COMPLETE_ERROR` y `REOPEN_ERROR` -- AC-3.11 a AC-3.14, AD-4.
- [x] `apps/ui/src/styles.scss` -- tokens de checkbox de `DESIGN.md` -- AD-7.
- [x] `apps/ui/src/app/task-card.ts`, `task-card.scss` -- checkbox nativo a la izquierda con `aria-label`; el click llama al `TaskStore`; `title` tachado y en `muted` si está completada -- AC-3.1, AC-3.5, AC-3.6, AC-3.18 a AC-3.20.
- [x] `apps/ui/src/app/app.html` -- una task card por completada en "Completadas"; "Nada pendiente" si hay `Task` y ninguna pendiente -- AC-3.3, AC-3.4, AC-3.10.
- [x] `apps/ui/src/app/**/*.spec.ts` -- tests de `TaskStore` y de `App`, uno o más por AC; en el test de AC-2.1, la aserción pasa a "sin delete button" -- AC-3.21.

**Acceptance Criteria:**
- AC-3.21 (REQ-26, OKR-1): The test suite shall contain one or more automated tests for each of AC-3.1 to AC-3.20, with the AC id in each test name.
- AD-10: WHEN `npm run test:coverage` runs, statements, branches, functions, and lines of `backend` and of `ui` shall each be above 90%.
- AD-8: WHEN `npm run test:backend:e2e` runs, the e2e tests shall leave the database `todo_app` unchanged.
- Stories 1 y 2: WHEN `npm test` runs, every AC-1.x and AC-2.x test shall pass.

## Implementation Notes

- **Repository:** `findById(id)` devuelve `null` si el id no existe o no es un `ObjectId`; `save(task)` actualiza solo `completedAt` con `updateOne`. El `TasksService` guarda solo si la regla de `Task` devolvió una `Task` distinta.
- **Controller:** una función `found()` arma el `TaskDto` y traduce `TaskNotFoundError` a `404` para los dos endpoints.
- **`TaskStore`:** los ids en curso viven en un `Set` privado, no en un signal: ningún component los lee, porque el checkbox no se deshabilita.
- **Tachado:** la clase `done` va en el host de la task card.
- **Test de AC-2.1:** ahora afirma "sin delete button".
- **Verificación (2026-12-13):** `npm test` (69 tests de `backend`, 106 de `ui`), `npm run test:coverage` y `npx nx run-many -t lint`, en verde. `npm run test:backend:e2e` no levantó el backend en `:3100` porque había un `npm start` del usuario corriendo y Nx esperó a ese `backend:serve`; los e2e se corrieron a mano contra `dist/apps/backend/main.js` en `:3100` con `todo_app_test`: 23 de 23. La verificación manual en el navegador no se hizo.

## Plan Change Log

## Review Triage Log

**Pasada 1 (2026-12-13, lente `quick`)** — high 0 · medium 0 · low 5 · false 2 · maybe-false 0. Sin intent_gap, bad_plan ni patch; nada diferido.

| # | Hallazgo | Veredicto | Ruta | Evidencia |
|---|---|---|---|---|
| 1 | `task-store.ts`, `replace()`: un éxito que llega tarde borra el banner de una falla más nueva de otra `Task` (o de una creación) | low | rechazado | Real: `_actionError.set(null)` corre en todo éxito, sin mirar el orden de inicio. Pide dos acciones en vuelo y respuestas cruzadas contra un backend local; el arreglo exige ordenar las acciones, no una corrección directa. `create()` de la story 2 tiene el mismo patrón. |
| 2 | `app.spec.ts`, AC-3.18: el test no dispara Espacio, solo `click()` | low | rechazado | Real: jsdom no convierte Espacio en `click`, y AD-8 deja fuera los tests en browser. El checkbox es un `input` nativo, que el navegador activa con Espacio. Queda como chequeo manual, que no se hizo. |
| 3 | `npm run test:backend:e2e` no pasó tal como está escrito | false | rechazado | No es un defecto del código: Nx esperó al `backend:serve` del `npm start` del usuario. Los 23 e2e pasaron contra `dist/apps/backend/main.js`, construido con `npx nx build backend` sobre este diff. El script queda sin correr; se avisa al usuario. |
| 4 | `mongoose-task.repository.ts`, `save()`: leer y guardar no es atómico, y no mira `matchedCount` | low | rechazado | Real con dos requests solapados o dos pestañas. El epic excluye el control de concurrencia (Boundaries, REQ-07); el caso de borrado intermedio recién existe con la story 4. |
| 5 | `app.html`, `task-card.ts`: al confirmar, la tarjeta se destruye en una columna y se crea en la otra, y el foco del teclado cae al `body` | low | rechazado | Real para quien usa Tab y Espacio. Ningún AC ni `EXPERIENCE.md` dice dónde queda el foco, y el arreglo suma manejo de foco. Se avisa al usuario como posible seguimiento. |
| 6 | `tasks.spec.ts` (e2e), AC-3.2: no lee el document, solo `GET /api/tasks` | false | rechazado | `GET /api/tasks` lee de MongoDB con `MongooseTaskRepository.findAll()`: el `completedAt` que devuelve es el guardado. `updatedAt` lo mantiene `timestamps` y no viaja en el `TaskDto`. |
| 7 | `task-store.ts`: los ids en curso van en un `Set`, no en un signal como dice la arquitectura | false | rechazado | Ningún component lee ese estado, porque el checkbox no se deshabilita (decisión del plan); AC-3.11 se cumple y tiene tests. Sin daño nombrado. |

Verificación: sin patches, el árbol es el mismo que pasó `npm test` (69 + 106), `npm run test:coverage`, lint y los 23 e2e corridos a mano.

## Design Notes

- **Checkbox sin actualización optimista:** el handler de `click` llama a `preventDefault()`, así el navegador no cambia la marca; `[checked]` sale de `task().completed` y cambia cuando el `TaskStore` reemplaza la `Task`. Espacio sobre un checkbox nativo dispara `click`, así que el teclado sale gratis.
- **AC-3.18 en jsdom:** jsdom no convierte Espacio en `click`. El test verifica el tipo del `input` y el request con `click()`; el Espacio real queda para el chequeo manual.
- **Acción en curso:** el `TaskStore` guarda los ids con un request sin responder e ignora otra llamada para ese id. El checkbox no se deshabilita: un `disabled` le quita el foco del teclado. Dos `Task` distintas pueden estar en curso a la vez.
- **Quién llama al `TaskStore`:** la task card lo inyecta, igual que el `TitleField`; no hay outputs que pasen por `App`.
- **Idempotencia:** vive en `Task` (`complete` devuelve `this` si ya está completada; `reopen`, si ya está pendiente). El `TasksService` pasa la fecha actual a `complete(now)`.
- **Leer y después guardar:** dos pasos, sin operación atómica; el control de concurrencia está fuera del epic (REQ-07).

## Verification

**Commands:**
- `npm test` -- expected: pasa; cada AC-3.1 a AC-3.20 aparece en el nombre de uno o más tests (contando los e2e), y los tests de AC-1.x y AC-2.x siguen en verde.
- `npm run test:backend:e2e` -- expected: pasa contra `todo_app_test`.
- `npm run test:coverage` -- expected: pasa, las cuatro métricas sobre 90% en `backend` y `ui`.
- `npx nx run-many -t lint` -- expected: sin errores.

**Manual checks (if no CLI):**
- Con `npm start`, en `localhost:4200`: marcar el checkbox de "Comprar leche" con el mouse y con Espacio. Pasa tachada al inicio de "Completadas"; al desmarcarla vuelve a su lugar en "Pendientes"; tras recargar, cada `Task` conserva su columna y su posición.
