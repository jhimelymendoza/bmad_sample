---
title: 'Setup + lista vacía'
type: feature
ticket: '1'
created: '2026-12-13'
status: ready-for-dev
baseline_revision: ''
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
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
- [ ] `package.json`, `nx.json`, `tsconfig.base.json`, `.gitignore` -- crear la raíz del workspace e instalar `nx`, `@nx/nest`, `@nx/angular`, `@nx/js` 24.1.1 -- base para los generators (AD-11).
- [ ] `apps/backend`, `apps/backend-e2e`, `apps/ui`, `libs/task-contract` -- correr los tres generators de AD-11, en orden y con sus flags -- estructura fijada por AD-9 y AD-11.
- [ ] `libs/task-contract/src/index.ts` -- exportar `TaskDto` y `CreateTaskDto` -- AD-3.
- [ ] `apps/backend/src/tasks/domain/` -- clase `Task` (`id`, `title`, `createdAt`, `completedAt`, getter `completed`) e interface `TaskRepository` con `findAll()` -- AD-1; sin imports de NestJS ni Mongoose.
- [ ] `apps/backend/src/tasks/application/tasks.service.ts` -- `TasksService.list()` -- AD-1.
- [ ] `apps/backend/src/tasks/infrastructure/` -- `TasksController` (`GET /api/tasks`, arma el `TaskDto`), schema de Mongoose con `timestamps`, `MongooseTaskRepository`, `TasksModule` -- AD-6, AC-1.10.
- [ ] `apps/backend/src/app/app.module.ts` -- `MongooseModule.forRoot` con `MONGODB_URI` y su default; importar `TasksModule`; borrar el controller y el service generados -- Data schema.
- [ ] `apps/backend/src/main.ts` -- puerto default `3001` -- decisión del usuario.
- [ ] `apps/backend/src/tasks/**/*.spec.ts` -- unit tests de `Task`, `TasksService` y `TasksController` con un `TaskRepository` falso en memoria -- AD-8, AD-10.
- [ ] `apps/backend-e2e/` -- e2e test de AC-1.10 que vacía `tasks` antes de cada test; el backend se levanta en un puerto propio contra `todo_app_test` -- AD-8.
- [ ] `apps/ui/src/styles.scss` -- tokens de `DESIGN.md` como CSS custom properties, estilos base y focus ring -- AD-7.
- [ ] `apps/ui/src/app/task-api.ts`, `apps/ui/src/app/task-store.ts` -- `TaskApi.list()` y `TaskStore` con signals (`loading`, `ready`, `loadError`; lista; columnas; `load()` y `retry()`) -- AD-5.
- [ ] `apps/ui/src/app/` -- `App` con el título y el tablero; components de columna, empty slot, skeleton card y panel de falla de carga; `provideHttpClient` en `app.config.ts` -- AC-1.1 a AC-1.9, AC-1.11.
- [ ] `apps/ui/src/app/**/*.spec.ts` -- tests de `TaskStore` y de los components con `HttpTestingController`, un test o más por AC -- AC-1.12.
- [ ] `apps/ui/proxy.conf.json` -- `/api` → `http://localhost:3001` -- AD-9, decisión del usuario.
- [ ] `apps/backend/jest.config.cts`, `apps/ui/project.json` -- coverage con umbral sobre 90% en las cuatro métricas y las exclusiones de AD-10 -- AD-10.
- [ ] `package.json` -- los diez scripts de AD-9, cada uno sobre un target de Nx -- AD-9.
- [ ] `_bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md` -- actualizar la tabla Stack con las versiones instaladas, y `:3000` → `:3001` en Story seam contracts y en AD-9 -- regla del Stack, decisión del usuario.

**Acceptance Criteria:**
- AC-1.12 (REQ-26, OKR-1): The test suite shall contain one or more automated tests for each of AC-1.1 to AC-1.11, with the AC id in each test name.
- AD-8: WHILE MongoDB is stopped, `npm test` shall pass.
- AD-8: WHEN `npm run test:backend:e2e` runs, the e2e tests shall leave the database `todo_app` unchanged.
- AD-9: WHEN the user runs `npm start`, `backend` shall respond on `:3001` and `ui` on `:4200`, and `/api` on `:4200` shall reach `backend`.
- AD-10: IF statements, branches, functions, or lines of `backend` or `ui` is 90% or less, THEN `npm run test:coverage` shall fail.
- Data schema: WHEN `backend` starts without `MONGODB_URI`, `backend` shall connect to `mongodb://localhost:27017/todo_app`.

## Implementation Notes

## Plan Change Log

## Review Triage Log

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
