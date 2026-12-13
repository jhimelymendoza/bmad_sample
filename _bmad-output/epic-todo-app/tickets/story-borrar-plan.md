---
title: 'Borrar'
type: feature
ticket: '4'
created: '2026-12-13'
status: built
baseline_revision: '609d04a7165620cc40a711ad37fe2be5bafdbfde'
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

**Traces:** REQ-19, REQ-20, REQ-21, REQ-23, REQ-24, REQ-26, INV-2, OKR-1

**Problem:** El usuario no puede borrar una `Task`: la task card no tiene delete button y el backend no tiene `DELETE /api/tasks/:id`.

**Approach:** Agregar `DELETE /api/tasks/:id` (`204`, o `404`) y, en la task card, un delete button que abre la delete confirmation dentro de la misma tarjeta. El `TaskStore` saca la `Task` de la lista solo cuando el backend confirma.

## Boundaries & Constraints

**Always:**
- INV-2 — Persistence: la tarjeta desaparece solo con una respuesta `2xx` (AD-4); ante una falla queda en su columna y posición, con su contenido normal (checkbox, `title`, delete button).
- AD-1, AD-3, AD-4, AD-5, AD-6, AD-7, AD-8, AD-10 del documento de arquitectura. La tarjeta en delete confirmation es estado visual local, fuera del `TaskStore`.
- Textos exactos de `EXPERIENCE.md#microcopy`, con las comillas “ ”. Los tokens `delete-button`, `button` y `button-danger` de `DESIGN.md` se declaran en `apps/ui/src/styles.scss`.
- El delete button, "Borrar" y "Cancelar" son `button` reales. El delete button lleva `aria-label` "Borrar tarea" (no el "Borrar: {title}" del mockup).
- La confirmación vive dentro de la tarjeta; una sola tarjeta a la vez.
- Con el `DELETE` sin responder, esa tarjeta ignora "Borrar", "Cancelar" y Escape.
- Tras "Cancelar", Escape, un borrado exitoso o una falla de borrado, el foco va al title field (la falla: decisión del usuario, 2026-12-13).
- Un `:id` desconocido o con formato inválido da `404`.
- Cada test lleva en su nombre el id del AC que cubre.

**Never:**
- Deshacer un borrado; ventana modal; `window.confirm`.
- Cambiar crear, completar y reabrir (stories 2 y 3) o el comportamiento del action error banner.
- Actualización optimista, spinner, un `GET /api/tasks` después de borrar.
- Librería de componentes, tests en browser, escribir en `todo_app` desde un test.
- Escribir en archivos de ticket o en otros documentos de `_bmad-output/`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| AC-4.1, AC-4.2, AC-4.18 | Delete button | Una tarjeta pendiente y una completada | Cada una tiene un `button` con nombre "Borrar tarea"; oculto salvo `:hover` o `:focus-within` de la tarjeta (CSS) | — |
| AC-4.3, AC-4.4, AC-4.5 (REQ-19) | Abrir confirmación | Click en el delete button de "Comprar leche" | La tarjeta muestra solo "¿Borrar “Comprar leche”? Es permanente, no se puede deshacer.", "Borrar" y "Cancelar"; foco en "Cancelar"; sin modal | — |
| AC-4.6 | Una a la vez | Con una confirmación abierta, click en el delete button de otra tarjeta | La primera vuelve a su contenido; solo la segunda está en confirmación | — |
| AC-4.7, AC-4.9, AC-4.17 (REQ-20) | Borrar | Click en "Borrar"; `DELETE /api/tasks/:id` → `204` | Un solo request; la tarjeta desaparece; el contador de su columna baja en 1; ningún `GET /api/tasks`; foco en el title field | No error expected |
| AC-4.8, AC-4.10 (REQ-20, INV-2) | Backend borra | `DELETE /api/tasks/:id` sobre una `Task` guardada, y luego `GET /api/tasks` | `204` sin body; la `Task` no está en la lista ni en la collection | — |
| AC-4.11, AC-4.16 (REQ-21) | Cancelar | Click en "Cancelar"; y, aparte, Escape | La tarjeta vuelve a su contenido; ningún request; foco en el title field | — |
| AC-4.12, AC-4.19 | Borrado en curso | Con el `DELETE` sin responder: otro click en "Borrar"; click en "Cancelar"; Escape | Ningún request nuevo; la tarjeta sigue en confirmación; al llegar el `204` desaparece | — |
| AC-4.13, AC-4.14 (REQ-23, REQ-24) | Falla | `DELETE` → `404`, `500` o error de red | Banner "No se pudo borrar la tarea. Probá de nuevo."; la tarjeta sigue en su columna y posición, con su contenido normal; foco en el title field | El frontend no lee el body del error |
| AC-4.15 (REQ-23) | No existe | `DELETE` con un `:id` que no existe, y con `abc` | `404` en los dos casos | `TaskNotFoundError` → `404` |
| AC-1.1, AC-3.10 | Columnas vacías | Se borra la única `Task`; y, aparte, la única pendiente habiendo una completada | "No hay tareas todavía"; y "Nada pendiente" | — |

</frozen-after-approval>

## Code Map

- `apps/backend/src/tasks/domain/task.repository.ts` -- `findAll`, `add`, `findById`, `save`. Falta borrar.
- `apps/backend/src/tasks/domain/task-not-found.error.ts` -- `TaskNotFoundError`; se reusa.
- `apps/backend/src/tasks/application/tasks.service.ts` -- clase plana (AD-1); `change()` privado es solo para completar y reabrir.
- `apps/backend/src/tasks/infrastructure/tasks.controller.ts` -- `found()` traduce `TaskNotFoundError` a `404` pero devuelve un `TaskDto`; el borrado no tiene body.
- `apps/backend/src/tasks/infrastructure/mongoose-task.repository.ts` -- `findById` ya valida con `Types.ObjectId.isValid` para evitar el `CastError`; el borrado necesita la misma validación.
- `apps/backend/src/tasks/testing/in-memory-task.repository.ts` -- repository falso; hay que sumarle el método nuevo.
- `apps/backend/src/tasks/infrastructure/tasks.module.spec.ts` -- levanta el module por HTTP con el repository en memoria: sirve para `204` y `404` reales.
- `apps/backend-e2e/src/backend/tasks.spec.ts`, `src/support/tasks-collection.ts` -- `insertTasks()` devuelve ids, `countTasks()` lee la collection. axios rechaza un `404` salvo con `validateStatus`.
- `apps/ui/src/app/task-api.ts` -- cuatro llamadas; falta `DELETE`.
- `apps/ui/src/app/task-store.ts` -- `replace()` es el patrón de acción (AD-4); `inProgress` es el `Set` de completar y reabrir; `_actionError`; constantes `*_ERROR`.
- `apps/ui/src/app/task-card.ts`, `task-card.scss` -- checkbox y `<span class="title">`; host `flex`; inyecta el `TaskStore`; sin outputs.
- `apps/ui/src/app/title-field.ts` -- `field` es un `viewChild` privado y solo toma el foco en `ngAfterViewInit`; falta un `focus()` público.
- `apps/ui/src/app/app.ts`, `app.html` -- dos `@for` con `<app-task-card [task]="task" />`; los empty slots ya salen de `store.tasks()` y `store.pending()`, así que AC-1.1 y AC-3.10 se cumplen sin cambios de template.
- `apps/ui/src/app/app.spec.ts` -- helpers `column()`, `counter()`, `emptySlot()`, `respond()`, `task()`. El test "AC-2.1: la task card muestra solo el title, sin delete button" se rompe con esta story.
- `apps/ui/src/styles.scss` -- `--button-padding`, `--color-danger`, `--color-on-danger` ya existen; faltan los tokens `delete-button`, `button` y `button-danger`.
- Coverage: umbral `90.01` en `apps/backend/jest.config.cts` y `apps/ui/project.json`; `MongooseTaskRepository` queda fuera y lo cubren los e2e.

## Tasks & Acceptance

**Execution:**
- [x] `apps/backend/src/tasks/domain/task.repository.ts`, `apps/backend/src/tasks/testing/in-memory-task.repository.ts` -- `remove(id)`, que devuelve `false` si no había una `Task` con ese id -- AD-1.
- [x] `apps/backend/src/tasks/application/tasks.service.ts` -- `delete(id)`: lanza `TaskNotFoundError` si `remove` devuelve `false` -- AC-4.8, AC-4.15.
- [x] `apps/backend/src/tasks/infrastructure/mongoose-task.repository.ts` -- `remove` con `deleteOne` y `deletedCount`; `false` con un id que no es `ObjectId` -- AC-4.15, AD-6.
- [x] `apps/backend/src/tasks/infrastructure/tasks.controller.ts` -- `@Delete(':id')` con `@HttpCode(204)`, sin body; `TaskNotFoundError` → `NotFoundException` -- AC-4.8, AC-4.15.
- [x] `apps/backend/src/tasks/**/*.spec.ts` -- unit tests de `TasksService`, `TasksController` y `TasksModule` por HTTP -- AC-4.8, AC-4.15.
- [x] `apps/backend-e2e/src/backend/tasks.spec.ts` -- e2e: `204` sin body, la `Task` no vuelve en `GET` ni queda en la collection; `404` con id inexistente y con `abc` -- AC-4.8, AC-4.10, AC-4.15.
- [x] `apps/ui/src/app/task-api.ts` -- `delete(id)` -- AC-4.7, AD-5.
- [x] `apps/ui/src/app/task-store.ts` -- `delete(id)` que devuelve `true` solo si el backend confirmó; ids con un borrado en curso e `isDeleting(id)`; saca la `Task` con `2xx` y limpia el banner; `DELETE_ERROR` -- AC-4.9, AC-4.12 a AC-4.14, AD-4.
- [x] `apps/ui/src/styles.scss` -- tokens `delete-button`, `button` y `button-danger` de `DESIGN.md` -- AD-7.
- [x] `apps/ui/src/app/task-card.ts`, `task-card.scss` -- delete button "✕" a la derecha; input `confirming` que cambia el contenido por la confirmación y pone el foco en "Cancelar"; outputs para pedir, confirmar y cancelar -- AC-4.1 a AC-4.5, AC-4.18.
- [x] `apps/ui/src/app/title-field.ts` -- `focus()` público -- AC-4.16, AC-4.17.
- [x] `apps/ui/src/app/app.ts`, `app.html` -- id de la tarjeta en confirmación; abrir, cancelar (click y Escape) y borrar; al cerrar, también tras una falla, foco al title field -- AC-4.6, AC-4.7, AC-4.11, AC-4.16, AC-4.17, AC-4.19.
- [x] `apps/ui/src/app/**/*.spec.ts` -- tests de `TaskStore` y de `App`, uno o más por AC; en el test de AC-2.1, quitar "sin delete button" del nombre y de la aserción -- AC-4.20.

**Acceptance Criteria:**
- AC-4.20 (REQ-26, OKR-1): The test suite shall contain one or more automated tests for each of AC-4.1 to AC-4.19, with the AC id in each test name.
- AD-10: WHEN `npm run test:coverage` runs, statements, branches, functions, and lines of `backend` and of `ui` shall each be above 90%.
- AD-8: WHEN `npm run test:backend:e2e` runs, the e2e tests shall leave the database `todo_app` unchanged.
- Stories 1 a 3: WHEN `npm test` runs, every AC-1.x, AC-2.x, and AC-3.x test shall pass.

## Implementation Notes

- **Repository:** `remove(id)` es un solo `deleteOne`; devuelve `false` si `deletedCount` es 0 o si el id no es un `ObjectId`.
- **Controller:** `orNotFound()` traduce `TaskNotFoundError` a `404`; `found()` de la story 3 ahora la reusa.
- **`App`:** `confirmingId` (signal), listener de Escape en `document`, y `confirmDelete(id)` que llama a `store.delete(id)`, cierra la confirmación y lleva el foco al title field, con éxito o con falla.
- **Task card:** el "✕" va en `content` de `::before`, no como texto del botón, para que el `textContent` de la tarjeta siga siendo el `title` (los tests de las stories 2 y 3 dependen de eso).
- **Dos borrados cruzados:** si se abre la confirmación de la tarjeta B con el `DELETE` de A sin responder, A vuelve a su contenido (AC-4.6) y, al llegar la respuesta de A, B sigue abierta y el foco va al title field. Hay un test que lo fija.
- **Test de AC-2.1:** perdió "sin delete button" del nombre y de la aserción.
- **Verificación (2026-12-13):** `npm test` (81 tests de `backend`, 145 de `ui`), `npm run test:coverage` (`backend` 100%; `ui` 99,2 / 100 / 96,82 / 100) y `npx nx run-many -t lint`, en verde. `npm run test:backend:e2e` no se corrió tal cual: había un `npm start` del usuario en `:3001` y `:4200` y Nx habría esperado a ese `backend:serve`; los e2e se corrieron a mano contra `dist/apps/backend/main.js` en `:3100` con `todo_app_test`: 29 de 29. La verificación manual en el navegador no se hizo.

## Plan Change Log

## Review Triage Log

**Pasada 1 (2026-12-13, lente `quick`)** — high 0 · medium 0 · low 5 · false 0 · maybe-false 0. Sin intent_gap ni bad_plan; un patch; nada diferido.

| # | Hallazgo | Veredicto | Ruta | Evidencia |
|---|---|---|---|---|
| 1 | `app.ts`, `openConfirmation()`: con el `DELETE` de A sin responder, abrir la confirmación de B devuelve A a su contenido, con checkbox y delete button activos | low | rechazado | Real: `openConfirmation` no mira `isDeleting`. Es lo que pide AC-4.6 leído literal; AC-4.12 y AC-4.19 listan solo "Borrar", "Cancelar" y Escape. Exige un click en otra tarjeta mientras un `DELETE` contra el backend local sigue sin responder; el arreglo suma un guard. Se avisa al usuario. |
| 2 | `app.ts`, `closeConfirmation()`: si el `DELETE` de A termina con la confirmación de B abierta, el foco salta de "Cancelar" de B al title field | low | rechazado | Real, y solo en el escenario del hallazgo 1. Sigue la regla de foco del plan al pie de la letra; Escape sigue cancelando B. El arreglo suma una rama de foco. |
| 3 | `task-store.ts`, `replace()`: un completar en curso cuya `Task` se borra antes puede recibir `404` y mostrar el banner de completar sobre una tarjeta que ya no está | low | rechazado | Real: `replace()` no mira si la `Task` sigue en la lista. Exige click en el checkbox, en el delete button y en "Borrar" antes de que responda el primer request local; el arreglo suma un guard. |
| 4 | `tasks.spec.ts` (e2e), AC-4.8, AC-4.10: `beforeReload` y `afterReload` eran dos `GET` seguidos; la comparación no probaba nada | low | patch | Real. Queda un solo `GET /api/tasks` tras el borrado, que afirma que solo sigue la completada, más `countTasks()`. Lo aplicó el implementador. |
| 5 | `app.spec.ts`, AC-4.2: ningún test falla si se quita la regla CSS de `:hover` y `:focus-within` | low | rechazado | Real: jsdom no aplica `:hover` y AD-8 deja fuera los tests en browser. Los tests verifican que el `button` existe y se enfoca; la visibilidad queda como chequeo manual, que no se hizo. |

Verificación tras el patch: `npm test` (81 + 145), `npm run test:coverage`, lint y los 29 e2e corridos a mano, en verde.

## Design Notes

- **Dónde vive "en confirmación":** un signal en `App` con el id de la tarjeta, o `null`; cada tarjeta recibe `[confirming]`. Un solo valor da "una a la vez" (AC-4.6) sin que las tarjetas se conozcan.
- **`App` llama a `store.delete(id)`, no la tarjeta:** con el `204` la tarjeta se destruye, y un output emitido desde un component destruido lanza error en Angular. `App` sobrevive al borrado, cierra la confirmación y mueve el foco. Es la excepción al patrón de la story 3, donde la tarjeta llama al `TaskStore`.
- **Escape:** listener de `document` en `App`, no en la tarjeta, para que funcione aunque el foco haya salido de la tarjeta. Sin confirmación abierta no hace nada.
- **Borrado en curso:** `Set` propio en el `TaskStore`, separado del de completar y reabrir: un completar sin responder no debe tragarse un "Borrar". `App` consulta `isDeleting(id)` para ignorar "Cancelar" y Escape; no hace falta un signal porque ningún template lo lee y los botones no se deshabilitan (perderían el foco).
- **Borrado atómico en el backend:** `remove` es un solo `deleteOne`; no hay buscar y después borrar.
- **Respuesta tardía de completar o reabrir sobre una `Task` ya borrada:** `replace()` hace `map` sobre la lista y no la encuentra; no la vuelve a agregar.
- **AC-4.2 en jsdom:** jsdom no aplica `:hover`. El test verifica que el `button` existe en las dos columnas; la visibilidad queda para el chequeo manual.

## Verification

**Commands:**
- `npm test` -- expected: pasa; cada AC-4.1 a AC-4.19 aparece en el nombre de uno o más tests (contando los e2e), y los tests de AC-1.x a AC-3.x siguen en verde.
- `npm run test:backend:e2e` -- expected: pasa contra `todo_app_test`. Si hay un `npm start` corriendo, Nx espera a ese `backend:serve`: frenarlo antes o avisar al usuario.
- `npm run test:coverage` -- expected: pasa, las cuatro métricas sobre 90% en `backend` y `ui`.
- `npx nx run-many -t lint` -- expected: sin errores.

**Manual checks (if no CLI):**
- Con `npm start`, en `localhost:4200`: pasar el mouse por "Comprar leche" y llegar con Tab; el delete button aparece en los dos casos. Click en el delete button y luego "Cancelar": la tarjeta queda como estaba. Otra vez, y "Borrar": la tarjeta desaparece y no vuelve tras recargar.
