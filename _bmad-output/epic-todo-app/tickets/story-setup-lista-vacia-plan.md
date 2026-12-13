---
title: 'Setup + lista vacía'
type: feature
ticket: '1'
created: '2026-12-13'
status: built
baseline_revision: 'c1fde9d6080c05b2d62509f10476423464f623f2'
route: full
route_source: auto
risk: medium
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

**Traces:** REQ-04, REQ-05, REQ-22, REQ-26, INV-3, OKR-1

**Problem:** El repo no tiene código. Las stories 2 a 4 necesitan el workspace Nx, el tablero y `GET /api/tasks`, y el usuario todavía no puede abrir la página.

**Approach:** Crear el workspace Nx (`backend`, `ui`, `task-contract`, `backend-e2e`) con los generators de AD-11, exponer `GET /api/tasks` sobre MongoDB con las capas de AD-1, y construir el tablero con sus estados de carga, sin tareas y falla de carga con reintento.

## Boundaries & Constraints

**Always:**
- INV-3 — No authentication: ningún endpoint ni pantalla pide credenciales.
- AD-1, AD-3, AD-5, AD-6, AD-7, AD-8, AD-9, AD-10, AD-11 del documento de arquitectura.
- Textos exactos de `EXPERIENCE.md#microcopy`; tokens de `DESIGN.md` como CSS custom properties globales, declarados una sola vez.
- `MONGODB_URI` con default `mongodb://localhost:27017/todo_app`; los e2e tests usan solo `todo_app_test`.
- Cada test lleva en su nombre el id del AC que cubre.
- Si un generator propone una versión distinta a la tabla Stack, se usa la del generator y se actualiza la tabla.
- Decisión del usuario (2026-12-13): `backend` escucha en `:3001`, no en `:3000`, porque otro proyecto del usuario ocupa `:3000`. Reemplaza el `:3000` de AD-9, de la story y del epic. Este build actualiza el documento de arquitectura; los archivos de ticket no se tocan.

**Never:**
- Title field, character counter, task cards, action error banner, `POST /api/tasks` y "Nada pendiente" (story 2 y story 3).
- Completar, reabrir y borrar (stories 3 y 4).
- Cambiar los documentos de `_bmad-output/` (salvo la tabla Stack y el puerto del backend en el documento de arquitectura) o el tooling de BMad.
- Librería de componentes de UI, CORS en el backend, tests en browser, CI.
- Detener o matar procesos que este build no inició.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| AC-1.1, AC-1.2, AC-1.9 (REQ-04) | Sin tareas | `GET /api/tasks` → `200` `[]` | "No hay tareas todavía" en "Pendientes"; "Lo que completes aparece acá" en "Completadas"; contadores `0` | No error expected |
| AC-1.3, AC-1.4, AC-1.11 (REQ-05) | Cargando | `GET /api/tasks` sin respuesta | 2 skeleton cards en "Pendientes", 1 en "Completadas"; contadores vacíos; ningún empty slot | No error expected |
| AC-1.5, AC-1.6 (REQ-22) | Falla de carga | `500` o error de red | Panel "No se pudo cargar la lista." con botón "Reintentar"; las dos columnas ocultas | El frontend no lee el body del error |
| AC-1.7 (REQ-22) | Reintento | Click en "Reintentar"; el segundo GET → `200` `[]` | Skeleton cards y luego el estado sin tareas | Otra falla vuelve al panel |
| AC-1.8 | Marco del tablero | Se abre la página | Título "Tareas"; "Pendientes" antes que "Completadas" en el DOM; sin login | — |
| AC-1.10 (INV-3) | Listar sin login | `GET /api/tasks` sin credenciales, `tasks` vacía en `todo_app_test` | `200` con `[]` | — |

</frozen-after-approval>

## Code Map

El repo no tiene código: solo `_bmad/`, `_bmad-output/`, `.claude/`, `.agents/` y `skills-lock.json`. No hay `.gitignore`. Verificado en un workspace de prueba, fuera del repo:

- `package.json`, `nx.json`, `tsconfig.base.json`, `.gitignore` -- se escriben a mano en la raíz. `create-nx-workspace --preset=apps` no sirve: arma un setup con project references que `@nx/angular:application` rechaza. `tsconfig.base.json` sin `composite`, sin `baseUrl` (TypeScript 6 lo marca como error) y con `moduleResolution: bundler`; `package.json` sin `workspaces`.
- `apps/backend/` -- lo genera `@nx/nest:application`. Trae `src/main.ts` (prefijo `api`, `process.env.PORT || 3000`; el default pasa a `3001`) y `src/app/app.controller.ts` + `app.service.ts` con sus specs ("Hello API"), que se borran.
- `apps/backend-e2e/` -- lo genera el mismo comando; ese es el nombre del proyecto de e2e. Su target `e2e` depende de `backend:serve`; `src/support/` espera y mata el puerto `PORT` (default 3000) y usa axios.
- `apps/ui/` -- lo genera `@nx/angular:application`. `proxy.conf.json` sale con `/backend` → `:3333`: se corrige a `/api` → `http://localhost:3001`. `src/app/nx-welcome.ts` se borra. Test runner: `@angular/build:unit-test` (Vitest).
- `libs/task-contract/` -- lo genera `@nx/js:library`; agrega el path `task-contract` a `tsconfig.base.json`.
- Versiones que eligen los generators: Angular `~22.2.0` (instala 22.2.7), no 22.3.3; NestJS 12.6.3; TypeScript 6.0.3; Jest 30.5; Vitest 4.1.
- Mongoose 9.13.4 (driver `mongodb` 7.9.1) conecta con el MongoDB 5.0.31 local. `todo_app_test` no tiene collections.
- Puertos: `:3000` lo ocupa un container de otro proyecto del usuario; `:3001`, `:3100` y `:4200` están libres.

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `nx.json`, `tsconfig.base.json`, `.gitignore` -- crear la raíz del workspace e instalar `nx`, `@nx/nest`, `@nx/angular`, `@nx/js` 24.1.1 -- base para los generators (AD-11).
- [x] `apps/backend`, `apps/backend-e2e`, `apps/ui`, `libs/task-contract` -- correr los tres generators de AD-11, en orden y con sus flags -- estructura fijada por AD-9 y AD-11.
- [x] `libs/task-contract/src/index.ts` -- exportar `TaskDto` y `CreateTaskDto` -- AD-3.
- [x] `apps/backend/src/tasks/domain/` -- clase `Task` (`id`, `title`, `createdAt`, `completedAt`, getter `completed`) e interface `TaskRepository` con `findAll()` -- AD-1; sin imports de NestJS ni Mongoose.
- [x] `apps/backend/src/tasks/application/tasks.service.ts` -- `TasksService.list()` -- AD-1.
- [x] `apps/backend/src/tasks/infrastructure/` -- `TasksController` (`GET /api/tasks`, arma el `TaskDto`), schema de Mongoose con `timestamps`, `MongooseTaskRepository`, `TasksModule` -- AD-6, AC-1.10.
- [x] `apps/backend/src/app/app.module.ts` -- `MongooseModule.forRoot` con `MONGODB_URI` y su default; importar `TasksModule`; borrar el controller y el service generados -- Data schema.
- [x] `apps/backend/src/main.ts` -- puerto default `3001` -- decisión del usuario.
- [x] `apps/backend/src/tasks/**/*.spec.ts` -- unit tests de `Task`, `TasksService` y `TasksController` con un `TaskRepository` falso en memoria -- AD-8, AD-10.
- [x] `apps/backend-e2e/` -- e2e test de AC-1.10 que vacía `tasks` antes de cada test; el backend se levanta en un puerto propio contra `todo_app_test` -- AD-8.
- [x] `apps/ui/src/styles.scss` -- tokens de `DESIGN.md` como CSS custom properties, estilos base y focus ring -- AD-7.
- [x] `apps/ui/src/app/task-api.ts`, `apps/ui/src/app/task-store.ts` -- `TaskApi.list()` y `TaskStore` con signals (`loading`, `ready`, `loadError`; lista; columnas; `load()` y `retry()`) -- AD-5.
- [x] `apps/ui/src/app/` -- `App` con el título y el tablero; components de columna, empty slot, skeleton card y panel de falla de carga; `provideHttpClient` en `app.config.ts` -- AC-1.1 a AC-1.9, AC-1.11.
- [x] `apps/ui/src/app/**/*.spec.ts` -- tests de `TaskStore` y de los components con `HttpTestingController`, un test o más por AC -- AC-1.12.
- [x] `apps/ui/proxy.conf.json` -- `/api` → `http://localhost:3001` -- AD-9, decisión del usuario.
- [x] `apps/backend/jest.config.cts`, `apps/ui/project.json` -- coverage con umbral sobre 90% en las cuatro métricas y las exclusiones de AD-10 -- AD-10.
- [x] `package.json` -- los diez scripts de AD-9, cada uno sobre un target de Nx -- AD-9.
- [x] `_bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md` -- actualizar la tabla Stack con las versiones instaladas, y `:3000` → `:3001` en Story seam contracts y en AD-9 -- regla del Stack, decisión del usuario.

**Acceptance Criteria:**
- AC-1.12 (REQ-26, OKR-1): The test suite shall contain one or more automated tests for each of AC-1.1 to AC-1.11, with the AC id in each test name.
- AD-8: WHILE MongoDB is stopped, `npm test` shall pass.
- AD-8: WHEN `npm run test:backend:e2e` runs, the e2e tests shall leave the database `todo_app` unchanged.
- AD-9: WHEN the user runs `npm start`, `backend` shall respond on `:3001` and `ui` on `:4200`, and `/api` on `:4200` shall reach `backend`.
- AD-10: IF statements, branches, functions, or lines of `backend` or `ui` is 90% or less, THEN `npm run test:coverage` shall fail.
- Data schema: WHEN `backend` starts without `MONGODB_URI`, `backend` shall connect to `mongodb://localhost:27017/todo_app`.

## Implementation Notes

- **`TasksService` sin decorators de NestJS:** `application/` importa solo `domain/` (AD-1), así que `TasksService` es una clase plana. `TasksModule` la registra con un factory provider que recibe el token `TASK_REPOSITORY` (definido en `domain/task.repository.ts`).
- **`mongodbUri()`:** el default de `MONGODB_URI` vive en `apps/backend/src/app/mongodb-uri.ts` para poder testearlo sin MongoDB.
- **Limpieza de `todo_app_test` en los e2e:** dentro del sandbox de Jest el driver `mongodb` 7.9.1 no conecta ("Missing required sub-document 'driver' in the client metadata document"). El test vacía y carga `tasks` con `apps/backend-e2e/src/support/tasks-collection.cjs`, que corre en un proceso de Node aparte y tiene fija la URI de `todo_app_test`.
- **Setup y teardown de los e2e:** el `global-setup.ts` generado no compila con `strict` (`globalThis.__TEARDOWN_MESSAGE__`); se reescribieron los tres archivos de `src/support/` sin ese global y con default `3100`.
- **`npm run test:backend:e2e`:** fija `PORT=3100` y `MONGODB_URI=mongodb://localhost:27017/todo_app_test` en el script y corre `nx e2e backend-e2e`. Correr `nx e2e backend-e2e` a mano, sin esas variables, levanta el backend en `:3001` contra `todo_app` y los tests fallan esperando `:3100`.
- **Coverage de `ui`:** se instaló `@vitest/coverage-v8` 4.1.12. El umbral y las exclusiones están en las opciones del target `test` de `apps/ui/project.json`.
- **Columnas con `Task`:** el `TaskStore` ya ordena las dos columnas, pero el tablero no dibuja task cards (story 2). Con pendientes cargadas, "Pendientes" muestra solo el contador.
- **Collection `tasks` vacía en `todo_app`:** el schema lleva `autoCreate: false`, así Mongoose crea la collection con el primer insert, como dice el documento de arquitectura. Antes de ese cambio, `npm start` la creó vacía durante la verificación; quedó así.
- **Verificación (2026-12-13):** `npm test` (11 tests de `backend`, 25 de `ui`), `npm run test:coverage` (100% en las cuatro métricas de los dos proyectos; con un solo spec los dos fallan por umbral), `npm run test:backend:e2e` (2 tests), `npx nx run-many -t lint` y `npm start` con los dos `curl` en `200` `[]`. Los unit tests de `backend` se corrieron también con `MONGODB_URI` apuntando a un puerto cerrado; MongoDB no se detuvo porque no lo inició este build. La verificación manual en el browser no se hizo.

## Plan Change Log

## Review Triage Log

**Pasada 1 (2026-12-13, lente `quick`)** — high 0 · medium 0 · low 7 · false 2 · maybe-false 0. Sin intent_gap ni bad_plan; nada diferido.

| # | Hallazgo | Veredicto | Ruta | Evidencia |
|---|---|---|---|---|
| 1 | `mongodb-uri.spec.ts`: los tests no llevan id de AC | false | rechazado | Cubren el criterio "Data schema" del plan, que no tiene id de AC; el nombre lleva esa etiqueta. |
| 2 | `app.spec.ts`: la aserción "no lee el body" estaba en el test de error de red, sin body `boom` | low | patch | Aserción movida al test de AC-1.5 con status 500, que sí envía `boom`. |
| 3 | `app.module.spec.ts`: el nombre del test promete más de lo que chequea | low | patch | Renombrado a "importa TasksModule y no declara providers propios". |
| 4 | El aislamiento de los e2e (`PORT`, `MONGODB_URI`) vive solo en el script de npm | low | rechazado | AD-9 fija `npm run test:backend:e2e` como única entrada. Correr `nx e2e backend-e2e` a mano falla esperando `:3100` y no escribe en `todo_app`. Las opciones del target no pasan variables a `backend:serve`; el arreglo suma complejidad. |
| 5 | `InMemoryTaskRepository` contaba como código de producción en el coverage | low | patch | Excluido `src/**/testing/**` de `collectCoverageFrom` y de `tsconfig.app.json`; el coverage sigue en 100%. |
| 6 | `styles.scss` no declara los valores de components de stories posteriores | low | rechazado | Colores, tipografía, radios y espaciado están completos. Declarar ahora valores sin uso es especulativo; queda una nota para la story 2. |
| 7 | Mongoose creaba `tasks` al arrancar; la arquitectura dice "con el primer insert" | low | patch | `autoCreate: false` en el schema; los e2e pasan. |
| 8 | Un document sin `createdAt` haría fallar `GET /api/tasks` con `500` | false | rechazado | Ningún camino de la app escribe un document sin `createdAt` (`timestamps`); es un estado que el programa no alcanza. |
| 9 | `package.json` mezclaba `^24.1.1` y `24.1.1` en los paquetes de Nx | low | patch | Los cuatro fijados en `24.1.1`; `package-lock.json` en sync (`npm ci --dry-run`). |

Verificación tras los patches: `npm test` (11 + 25), `npm run test:coverage` (100% en los dos proyectos), `npm run test:backend:e2e` (2), lint sin errores. Verificación manual en el navegador hecha antes de los patches: estado sin tareas, falla de carga y "Reintentar".

## Design Notes

- **Puerto de los e2e:** `npm run test:backend:e2e` levanta el backend en `:3100` con `MONGODB_URI=mongodb://localhost:27017/todo_app_test`, para no chocar con `npm start` ni tocar `todo_app`. El setup y el teardown generados usan `PORT` con default `3000`: el default pasa a `3100`, así el teardown nunca mata el `:3000` del otro proyecto.
- **Umbral de coverage:** Jest y Vitest fallan por debajo del umbral, y AD-10 pide fallar también en 90% exacto. El umbral se fija en `90.01`.
- **`Task` en S1:** solo lo que `GET` necesita. `create`, `complete`, `reopen` y la validación del `title` entran en las stories 2 y 3.
- **`completed`:** no se guarda; el controller lo calcula desde `completedAt` al armar el `TaskDto`.

## Verification

**Commands:**
- `npm test` -- expected: pasa, también con MongoDB detenido; cada AC-1.1 a AC-1.11 aparece en el nombre de un test (AC-1.10 en el e2e).
- `npm run test:backend:e2e` -- expected: pasa contra `todo_app_test`.
- `npm run test:coverage` -- expected: pasa, las cuatro métricas sobre 90% en `backend` y `ui`.
- `npx nx run-many -t lint` -- expected: sin errores.
- `npm start` y luego `curl -i localhost:3001/api/tasks` y `curl -i localhost:4200/api/tasks` -- expected: `200` con `[]` en los dos.

**Manual checks (if no CLI):**
- Con `npm start` y la database vacía, `localhost:4200` muestra "No hay tareas todavía"; con el backend apagado muestra "No se pudo cargar la lista." y "Reintentar" vuelve a cargar.
