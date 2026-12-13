---
title: 'Capturar tareas y verlas en el tablero'
type: feature
ticket: '2'
created: '2026-12-13'
status: built
baseline_revision: 'd442a394f47490d200208fe5427e13277f02b0df'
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

**Traces:** REQ-01, REQ-02, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14, REQ-15, REQ-23, REQ-24, REQ-25, REQ-26, INV-1, INV-2, OKR-1

**Problem:** El tablero de la story 1 carga la lista pero no dibuja ninguna `Task`, y el usuario no tiene cómo crear una.

**Approach:** Agregar `POST /api/tasks` con la validación del `title` en `domain/`, y en el tablero el title field con su character counter, la task card (solo `title`) y el action error banner. El `TaskStore` aplica el `TaskDto` de la respuesta, sin actualización optimista.

## Boundaries & Constraints

**Always:**
- INV-1 — Valid title: el backend guarda solo `Task` con `title` de 1 a 200 caracteres, ya con trim.
- INV-2 — Persistence: el tablero muestra solo `Task` guardadas; la lista cambia solo con una respuesta `2xx` (AD-4).
- AD-1, AD-2, AD-3, AD-5, AD-6, AD-7, AD-8, AD-10 del documento de arquitectura.
- Textos exactos de `EXPERIENCE.md#microcopy`. Los tokens nuevos de `DESIGN.md` (task-card, title-field, error-banner) se declaran en `apps/ui/src/styles.scss`, no en cada component.
- Nombre accesible "Cerrar" para la "×" del banner; el banner lleva `role="alert"`.
- Un `title` de solo dígitos en texto, por ejemplo "5", es válido.
- Cada test lleva en su nombre el id del AC que cubre.

**Never:**
- Checkbox, tarjetas en "Completadas", tachado y "Nada pendiente" (story 3). Delete button y delete confirmation (story 4).
- Cambiar los estados sin tareas, de carga y de falla de carga de la story 1, o el contrato de `GET /api/tasks`.
- Botón "Agregar", actualización optimista, un `GET /api/tasks` después de crear.
- Librería de componentes, CORS, tests en browser, escribir en `todo_app` desde un test.
- Escribir en archivos de ticket o en otros documentos de `_bmad-output/`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| AC-2.1, AC-2.2 (REQ-01, REQ-02) | Lista con tareas | `GET /api/tasks` → tres pendientes, `createdAt` distintos, en cualquier orden | Tres task cards en "Pendientes", de la más nueva a la más vieja; contador 3 | No error expected |
| AC-2.3 (REQ-06, INV-2) | Recarga | Dos `Task` creadas; se vuelve a pedir `GET /api/tasks` | Las mismas dos, con los mismos `id`, `title` y `createdAt`, en el mismo orden | — |
| AC-2.4 (REQ-07) | Sin sync en vivo | Una creación termina bien | Ningún `GET /api/tasks` nuevo; solo al abrir y tras "Reintentar" | — |
| AC-2.5, AC-2.25, AC-2.26 | Title field | Se abre la página | Foco en el campo; placeholder "¿Qué hay que hacer?"; "Enter para agregar" debajo; es el primer elemento de "Pendientes"; no hay botón "Agregar" | — |
| AC-2.6, AC-2.7, AC-2.9, AC-2.10 (REQ-08, REQ-09, REQ-02, REQ-10) | Crear | "  Comprar leche  " + Enter; `POST /api/tasks` → `201` | Request con `title` "Comprar leche"; la tarjeta es la primera de "Pendientes"; campo vacío y con foco | No error expected |
| AC-2.8 (REQ-09) | Backend crea | `POST /api/tasks` con `{ "title": "  Comprar leche  " }`; con 200 caracteres; con 200 más espacios alrededor | `201` con `title` con trim, `completed` false, `completedAt` null, `createdAt` ISO 8601 | — |
| AC-2.11 (REQ-11) | Título vacío | Enter con "" y con "   " | Ningún request; sin banner; tablero igual | Sin mensaje |
| AC-2.12, AC-2.13, AC-2.14 (REQ-12, REQ-13) | Límite y contador | 0, 13, 179, 180 y 200 caracteres escritos | "0/200", "13/200"; desde "180/200" en color `danger`; el campo tiene `maxlength` 200 | — |
| AC-2.15 (REQ-14) | Duplicados | Dos creaciones con "Comprar leche" | Dos `Task` y dos task cards con el mismo `title` | — |
| AC-2.16, AC-2.17, AC-2.28 (REQ-15, INV-1) | Backend rechaza | `POST /api/tasks` con `title` "", "   ", 201 caracteres, o body `{}` | `400`; la collection `tasks` no gana documentos | `InvalidTitleError` → `400` |
| AC-2.18, AC-2.19, AC-2.20, AC-2.27, AC-2.29 (REQ-23, REQ-24, REQ-25) | Falla al crear | "Comprar leche" + Enter; `POST` → `400`, `500` o error de red | Banner "No se pudo agregar la tarea. Probá de nuevo." con `role="alert"` y botón "×" de nombre "Cerrar"; tablero igual; el texto sigue en el campo, con foco | El frontend no lee el body del error |
| AC-2.21, AC-2.22 | Banner se va | Click en "×"; o una creación que termina bien | El banner desaparece | — |
| AC-2.23, AC-2.24 | Enter ignorado | Enter durante la carga inicial; segundo Enter con un `POST` sin responder | Ningún request nuevo; sin tarjeta nueva; el texto sigue en el campo | — |

</frozen-after-approval>

## Code Map

- `libs/task-contract/src/index.ts` -- ya exporta `TaskDto` y `CreateTaskDto`. No cambia.
- `apps/backend/src/tasks/domain/task.ts` -- clase `Task` (`id`, `title`, `createdAt`, `completedAt`, getter `completed`). Sin `create` ni validación todavía.
- `apps/backend/src/tasks/domain/task.repository.ts` -- `TASK_REPOSITORY` e interface con solo `findAll()`.
- `apps/backend/src/tasks/application/tasks.service.ts` -- clase plana, sin decorators de NestJS (AD-1); solo `list()`.
- `apps/backend/src/tasks/infrastructure/tasks.controller.ts` -- `@Get()` y la función `toTaskDto`, que se reusa para la respuesta del `POST`.
- `apps/backend/src/tasks/infrastructure/mongoose-task.repository.ts` -- el mapeo document → `Task` está inline en `findAll()`; `task.schema.ts` ya tiene `timestamps` y `completedAt` con default `null`. El schema no cambia.
- `apps/backend/src/tasks/testing/in-memory-task.repository.ts` -- repository falso de los unit tests; excluido del coverage.
- `apps/backend/src/tasks/infrastructure/tasks.module.spec.ts` -- levanta el module por HTTP con el repository en memoria, sin MongoDB: sirve para testear `201` y `400` con body real.
- `apps/backend/src/main.ts` -- sin `ValidationPipe`. No cambia.
- `apps/backend-e2e/src/backend/tasks.spec.ts`, `src/support/tasks-collection.ts` -- `clearTasks()` antes de cada test; axios con base `:3100`. axios rechaza un `400` salvo con `validateStatus`.
- `apps/ui/src/app/task-api.ts` -- solo `list()`. `apps/ui/src/app/task-store.ts` -- signals `status`, `tasks`, y `pending` / `completed` ya ordenadas; `load()` y `retry()`.
- `apps/ui/src/app/app.html` -- "Pendientes" proyecta skeleton cards o el empty slot dentro de `app-column`; no dibuja tarjetas. El panel de falla de carga reemplaza las dos columnas.
- `apps/ui/src/app/column.ts` -- `.column-body` es un grid con `gap` de `--space-2` y `<ng-content />`. No cambia.
- `apps/ui/src/app/app.spec.ts` -- helpers `column()`, `counter()`, `respond()`, `task()`. El test de AC-1.8 afirma `page.querySelector('input, form')` nulo: el title field lo rompe.
- `apps/ui/src/styles.scss` -- tokens globales; faltan los de task-card, title-field y error-banner.
- Coverage: umbral `90.01` en `apps/backend/jest.config.cts` y en `apps/ui/project.json`; hoy 100% en los dos.

## Tasks & Acceptance

**Execution:**
- [x] `apps/backend/src/tasks/domain/task.ts` -- `Task.create(rawTitle)`: trim, valida 1 a 200, lanza `InvalidTitleError` (misma carpeta) si falla o si no es texto -- AD-2, INV-1.
- [x] `apps/backend/src/tasks/domain/task.repository.ts`, `apps/backend/src/tasks/testing/in-memory-task.repository.ts` -- método para guardar una `Task` nueva, que devuelve la `Task` con `id` y `createdAt` -- AD-1.
- [x] `apps/backend/src/tasks/application/tasks.service.ts` -- `create(rawTitle)`: valida con `Task.create` y guarda -- AD-1.
- [x] `apps/backend/src/tasks/infrastructure/mongoose-task.repository.ts` -- implementar el guardado con el model; extraer el mapeo document → `Task` para los dos métodos -- AD-6.
- [x] `apps/backend/src/tasks/infrastructure/tasks.controller.ts` -- `@Post()` que responde `201` con `toTaskDto`; `InvalidTitleError` → `BadRequestException`; tolera un body ausente -- AC-2.8, AC-2.16, AC-2.28.
- [x] `apps/backend/src/tasks/**/*.spec.ts` -- unit tests de `Task.create`, `TasksService.create`, `TasksController` y `TasksModule` por HTTP (`201`, `400`, repository sin cambios tras un rechazo) -- AC-2.8, AC-2.15, AC-2.16, AC-2.17, AC-2.28.
- [x] `apps/backend-e2e/src/backend/tasks.spec.ts` -- e2e de `POST /api/tasks`: crear, límites de 200, duplicados, rechazos sin documentos nuevos, y crear dos + `GET` -- AC-2.3, AC-2.8, AC-2.15, AC-2.16, AC-2.17, AC-2.28.
- [x] `apps/ui/src/app/task-api.ts` -- `create(title)` → `POST /api/tasks` -- AD-5.
- [x] `apps/ui/src/app/task-store.ts` -- signals `creating` y `actionError`; `create(title)` y `dismissError()` -- AD-4, AD-5.
- [x] `apps/ui/src/styles.scss` -- tokens de task-card, title-field y error-banner de `DESIGN.md` -- AD-7.
- [x] `apps/ui/src/app/title-field.ts`, `title-field.scss` -- campo con `maxlength` 200, placeholder, ayuda, character counter y foco al aparecer; Enter llama al `TaskStore` -- AC-2.5, AC-2.10 a AC-2.14, AC-2.20, AC-2.25, AC-2.26.
- [x] `apps/ui/src/app/task-card.ts`, `task-card.scss` -- tarjeta con solo el `title`, sin cortar -- AC-2.1.
- [x] `apps/ui/src/app/error-banner.ts`, `error-banner.scss` -- mensaje, `role="alert"` y botón "×" con `aria-label` "Cerrar" -- AC-2.21, AC-2.27, AC-2.29.
- [x] `apps/ui/src/app/app.html`, `apps/ui/src/app/app.ts` -- banner entre el título y el tablero; title field como primer elemento de "Pendientes"; una task card por pendiente -- AC-2.1, AC-2.2, AC-2.9.
- [x] `apps/ui/src/app/**/*.spec.ts` -- tests de `TaskStore` y de `App` con `HttpTestingController`, uno o más por AC; en el test de AC-1.8, cambiar la aserción `input, form` por una que siga probando "sin login" (ningún `form` ni `input` de tipo `password`) -- AC-2.30.

**Acceptance Criteria:**
- AC-2.30 (REQ-26, OKR-1): The test suite shall contain one or more automated tests for each of AC-2.1 to AC-2.29, with the AC id in each test name.
- AD-10: WHEN `npm run test:coverage` runs, statements, branches, functions, and lines of `backend` and of `ui` shall each be above 90%.
- AD-8: WHEN `npm run test:backend:e2e` runs, the e2e tests shall leave the database `todo_app` unchanged.
- Story 1: WHEN `npm test` runs, every AC-1.x test shall pass.

## Implementation Notes

- **`Task.create` y el repository:** `Task.create(rawTitle)` devuelve el `title` validado; `TaskRepository.add(title)` devuelve la `Task` guardada. El error de dominio vive en `domain/invalid-title.error.ts`.
- **`TaskStore.create`:** devuelve `Promise<boolean>`. Ignora la llamada si el estado no es `ready` (cubre `loading` y `loadError`) o si hay una creación en curso.
- **Texto escrito durante un `POST` en curso:** el campo se limpia solo si su texto sigue siendo el que se envió; lo que el usuario escribió mientras esperaba se conserva (test bajo AC-2.24).
- **Nombre accesible del campo:** `aria-label="Título de la tarea"`, tomado del mockup; no está en la tabla de microcopy.
- **Helper de e2e fuera de la lista de tasks:** `countTasks()` y el comando `count` en `apps/backend-e2e/src/support/tasks-collection.*`, para chequear los rechazos contra la collection.
- **Límite de 200 en `ui`:** jsdom no aplica `maxlength`; el test de AC-2.12 verifica el atributo y "200/200".
- **Verificación (2026-12-13):** `npm test` (44 tests de `backend`, 71 de `ui`), `npm run test:coverage` (100% en las cuatro métricas de los dos proyectos), `npm run test:backend:e2e` (13 tests) y `npx nx run-many -t lint`, todos en verde antes y después de los patches de la revisión. La verificación manual en el navegador no se hizo.

## Plan Change Log

## Review Triage Log

**Pasada 1 (2026-12-13, lente `quick`)** — high 0 · medium 0 · low 4 · false 0 · maybe-false 0. Sin intent_gap ni bad_plan; nada diferido.

| # | Hallazgo | Veredicto | Ruta | Evidencia |
|---|---|---|---|---|
| 1 | `tasks.controller.ts`: el body del `POST` usa una forma inline y el backend no importa `CreateTaskDto` (AD-3) | low | patch | El tipo del body ahora deriva de `CreateTaskDto` (`Partial<Record<keyof CreateTaskDto, unknown>> \| null`). |
| 2 | `error-banner.ts`: un click en "×" saca el foco del title field; otro Enter ya no reintenta | low | patch | `(mousedown)="$event.preventDefault()"` en el botón; el test de AC-2.21 afirma `defaultPrevented` y el foco en el campo. jsdom no mueve el foco con `click()`: el comportamiento real del mouse no se probó en un navegador. |
| 3 | `app.spec.ts`, AC-2.3: la "recarga" compartía el `TaskStore` con la primera página | low | patch | El test destruye el primer fixture y reconfigura el testing module; la segunda `App` arranca con un `TaskStore` nuevo. |
| 4 | `app.spec.ts`, AC-2.12: el límite de 200 descansa solo en el atributo `maxlength` | low | rechazado | El navegador aplica `maxlength` a lo que escribe el usuario, y ningún camino de la app carga texto en el campo por código. Un guard propio suma código para un caso inalcanzable. |

Verificación tras los patches: `npm run test:coverage` (44 + 71, 100% en los dos proyectos), `npm run test:backend:e2e` (13), lint sin errores.

## Design Notes

- **`Task.create` no devuelve una `Task`:** el `id` y el `createdAt` los fija MongoDB al guardar (`timestamps`). `Task.create(rawTitle)` devuelve el `title` ya validado, y el repository devuelve la `Task` guardada. `rawTitle` es `unknown`: un body sin `title`, o con un `title` que no es texto, cae en el mismo `InvalidTitleError`.
- **Largo del `title`:** `length` de JavaScript después de `trim()`, igual que el `maxlength` del campo.
- **Quién hace trim en el frontend:** el `TaskStore`. Con el resultado vacío no llama a `TaskApi` ni toca `actionError`.
- **Cómo se entera el title field:** `TaskStore.create` informa si la `Task` se creó; el campo se limpia solo en ese caso. El texto del campo es estado visual local (AD-5).
- **Foco tras la falla de carga:** el title field se destruye con las columnas y se vuelve a crear con "Reintentar"; toma el foco cada vez que aparece.
- **Rechazo en el controller:** un `try/catch` en el método, sin exception filter: hay un solo error de dominio.

## Verification

**Commands:**
- `npm test` -- expected: pasa; cada AC-2.1 a AC-2.29 aparece en el nombre de uno o más tests (contando los e2e), y los tests de AC-1.x siguen en verde.
- `npm run test:backend:e2e` -- expected: pasa contra `todo_app_test`.
- `npm run test:coverage` -- expected: pasa, las cuatro métricas sobre 90% en `backend` y `ui`.
- `npx nx run-many -t lint` -- expected: sin errores.

**Manual checks (if no CLI):**
- Con `npm start`, en `localhost:4200`: escribir "Comprar leche" y Enter. Aparece como primera tarjeta de "Pendientes", el campo queda vacío y con foco, y tras recargar la tarjeta sigue ahí.
