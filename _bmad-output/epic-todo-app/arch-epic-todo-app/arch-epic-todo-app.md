---
title: "TO-DO List Web App — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
category: delivery
status: final
created: "2026-12-13"
updated: "2026-12-13"
sources:
  - ../epic-todo-app.md
  - ../prd-epic-todo-app/prd-epic-todo-app.md
  - ../ux-quick-todo-app/ux-quick-todo-app.md
  - ../ux-quick-todo-app/EXPERIENCE.md
  - ../ux-quick-todo-app/DESIGN.md
---

# TO-DO List Web App — Epic Technical Design

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine): alcance, paradigma, restricciones del PRD y de la UX
- [Codebase grounding](#codebase-grounding): repo sin código, Node, MongoDB 5.0 en Docker
- [Story seam contracts](#story-seam-contracts): `TaskDto`, endpoints REST, reglas del contrato
- [Data schema and migrations](#data-schema-and-migrations): collection `tasks`, `completedAt`, `updatedAt`
- [Component and state flows](#component-and-state-flows): capas DDD, `TaskStore`, flujo de una acción
- [Invariants and decisions](#invariants-and-decisions): AD-1 a AD-11
- [Stack](#stack): versiones fijadas
- [Spine impact and deferred](#spine-impact-and-deferred): CI, concurrencia, detalles de cada story
- [Open questions](#open-questions): ninguna

## Context and inherited spine

Diseño técnico del epic [TO-DO List Web App](../epic-todo-app.md), según su [PRD](../prd-epic-todo-app/prd-epic-todo-app.md) (v1.3.0) y su [Quick UX](../ux-quick-todo-app/ux-quick-todo-app.md). Proyecto hobby, un solo usuario, todo en local.

- **Parent spine:** ninguno. Epic standalone; las decisiones `AD-n` empiezan en `AD-1`.
- **Paradigma:** una SPA Angular que llama por HTTP a una REST API NestJS, que persiste en MongoDB. El backend tiene un solo module de negocio, `tasks` (un solo bounded context en términos de DDD).
- **Stack fijado por el PRD:** monorepo Nx, Angular, NestJS con DDD simple, MongoDB en `mongodb://localhost:27017`.
- **Límite operacional:** solo `localhost`. Sin deploy, sin login (INV-3), sin mobile.
- **Telemetría:** ninguna. La única señal es el test run en local (OKR-1, REQ-26).
- **Lo que este documento debe cumplir:** valid title (INV-1), persistence (INV-2), no authentication (INV-3), app funcionando (OKR-1), y REQ-01 a REQ-26.
- **Restricción de UX:** sin actualización optimista; el tablero cambia cuando el backend confirma ([EXPERIENCE.md](../ux-quick-todo-app/EXPERIENCE.md#component-patterns)).
- **Preguntas que este documento responde:** DDD en NestJS (OQ-1), NestJS con MongoDB (OQ-2), y librería de componentes en Angular (pregunta abierta del Quick UX).

## Codebase grounding

Revisado el 2026-12-13.

- **Código:** no hay. El repo contiene solo documentos de planning (`_bmad-output/`) y tooling de BMad. S1 crea el workspace Nx desde cero; no hay patrones existentes que respetar.
- **Máquina local:** Node v24.15.0, npm 11.12.1.
- **MongoDB:** corre en Docker, imagen `mongodb/mongodb-community-server:5.0-ubuntu2004`, puerto `27017` abierto. Es MongoDB 5.0. El usuario decidió no cambiar la versión; S1 confirma que el driver conecta.
- **Versiones actuales en npm:** ver [Stack](#stack).

## Story seam contracts

Contrato HTTP entre el frontend Angular y el backend NestJS. Las stories S1 a S4 del PRD lo respetan.

**`TaskDto`.** Vive en la lib compartida `task-contract` (`libs/task-contract`). El frontend y el backend importan el mismo tipo.

```ts
interface TaskDto {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;          // ISO 8601
  completedAt: string | null; // null si la Task está pendiente
}

interface CreateTaskDto {
  title: string;
}
```

**Endpoints.**

| Acción | Request | Éxito | Falla | Story | REQ |
|---|---|---|---|---|---|
| Listar | `GET /api/tasks` | `200` con `TaskDto[]` | — | S1 | REQ-01 |
| Crear | `POST /api/tasks` con `CreateTaskDto` | `201` con el `TaskDto` creado | `400` si el `title` queda fuera de 1 a 200 | S2 | REQ-09, REQ-15 |
| Completar | `POST /api/tasks/:id/complete`, sin body | `200` con el `TaskDto` actualizado | `404` si la `Task` no existe | S3 | REQ-16 |
| Reabrir | `POST /api/tasks/:id/reopen`, sin body | `200` con el `TaskDto` actualizado | `404` si la `Task` no existe | S3 | REQ-18 |
| Borrar | `DELETE /api/tasks/:id` | `204` sin body | `404` si la `Task` no existe | S4 | REQ-20 |

**Reglas.**

- El backend hace trim del `title` y después valida el largo (INV-1, REQ-15).
- `GET /api/tasks` devuelve todas las `Task` sin un orden garantizado.
- El frontend ordena las dos columnas (REQ-02, REQ-03).
- Tras una acción exitosa, el frontend aplica el `TaskDto` de la respuesta a su lista en memoria. El frontend no vuelve a llamar a `GET /api/tasks`.
- Completar una `Task` ya completada devuelve `200` y conserva el `completedAt` original.
- Reabrir una `Task` pendiente devuelve `200` sin cambios.
- Un `:id` con formato inválido devuelve `404`.
- El frontend trata como falla toda respuesta que no es `2xx` y todo error de red (REQ-22, REQ-23). El frontend no lee el body del error.
- El `404` cubre el caso de dos pestañas del PRD: una acción sobre una `Task` ya borrada es una falla de acción.
- En desarrollo, el dev server de Angular (`:4200`) redirige `/api` al backend (`:3001`) con un proxy. El backend no habilita CORS.

No se emite `contract.yaml`: ningún otro epic ni cliente externo consume esta API.

## Data schema and migrations

**Collection `tasks`**, en la database `todo_app`.

| Campo | Tipo | Regla |
|---|---|---|
| `_id` | `ObjectId` | MongoDB lo genera. Viaja como `id` (string) en el `TaskDto`. |
| `title` | `string` | Requerido, de 1 a 200 caracteres, ya con trim (INV-1). |
| `createdAt` | `Date` | El backend lo fija al crear. No cambia. |
| `completedAt` | `Date \| null` | `null` si la `Task` está pendiente. El backend lo fija al completar y lo pone en `null` al reabrir. |
| `updatedAt` | `Date` | El backend lo actualiza en cada escritura. Reservado para control de concurrencia futuro. |

- **`completed` no se guarda.** Una `Task` está completada si `completedAt` no es `null`. El backend calcula `completed` al armar el `TaskDto`.
- **`updatedAt` no viaja en el `TaskDto`.** Este epic no implementa control de concurrencia (REQ-07); el campo solo se persiste. Mongoose lo mantiene con la opción `timestamps` del schema.
- **Connection string:** variable de entorno `MONGODB_URI`, con default `mongodb://localhost:27017/todo_app`.
- **Indexes:** solo el de `_id`.
- **Migrations:** ninguna. Mongoose crea la collection con el primer insert.

## Component and state flows

**Backend: module `tasks`.** Responde DDD en NestJS (OQ-1).

| Carpeta | Contenido | Puede importar |
|---|---|---|
| `domain/` | Clase `Task` (`create`, `complete`, `reopen`, validación del `title`) e interface `TaskRepository` | Nada externo: ni NestJS ni Mongoose |
| `application/` | `TasksService` con cinco métodos: list, create, complete, reopen, delete | Solo `domain/` |
| `infrastructure/` | `TasksController` (HTTP), schema de Mongoose y `MongooseTaskRepository` | `application/` y `domain/` |

Fuera de alcance: CQRS, domain events, value objects y una clase por use case.

**Frontend.**

| Pieza | Responsabilidad |
|---|---|
| `TaskApi` | Las cinco llamadas HTTP del contrato. |
| `TaskStore` | Estado de la pantalla con signals: estado de carga (`loading`, `ready`, `loadError`), lista de `Task`, mensaje de error de acción, acciones en curso. Calcula las dos columnas ordenadas. |
| Components | Muestran el estado del `TaskStore` y le notifican las acciones del usuario. No llaman a HTTP. |

**Flujo de una acción.** Crear, completar, reabrir y borrar siguen el mismo patrón.

```mermaid
sequenceDiagram
    actor U as Usuario
    participant C as Task card
    participant S as TaskStore
    participant A as Backend
    U->>C: click en checkbox
    C->>S: complete(id)
    S->>S: marca la Task como "en curso" (checkbox bloqueado)
    S->>A: POST /api/tasks/:id/complete
    alt 200
        A-->>S: TaskDto
        S->>S: reemplaza la Task, limpia el error banner
        S-->>C: la tarjeta pasa a "Completadas"
    else falla
        A-->>S: 404, 5xx o error de red
        S->>S: lista sin cambios, setea el mensaje de error
        S-->>C: aparece el action error banner
    end
```

Flujo de completar una `Task`, con éxito y con falla (REQ-16, REQ-23, REQ-24).

**Carga inicial.** El `TaskStore` empieza en `loading` y llama a `GET /api/tasks`. Con `200` pasa a `ready`; con falla pasa a `loadError` (REQ-22). "Reintentar" vuelve a `loading`. Mientras el estado es `loading`, el `TaskStore` ignora la acción de crear (REQ-05).

## Invariants and decisions

### AD-1 — Capas del module `tasks`

- **Binds:** todo el código del backend (S1 a S4).
- **Prevents:** lógica de negocio en el controller o en el schema de Mongoose.
- **Rule:** `domain/` no importa NestJS ni Mongoose. `application/` importa solo `domain/`. `infrastructure/` implementa la interface `TaskRepository`.
- **Why:** responde DDD en NestJS (OQ-1) con el mínimo de capas.

### AD-2 — El `title` se valida en `domain/`

- **Binds:** la creación de una `Task` (S2).
- **Prevents:** dos validaciones distintas del mismo `title`.
- **Rule:** la clase `Task` hace trim del `title` y rechaza un largo fuera de 1 a 200. El `TasksController` traduce ese rechazo a `400`.
- **Why:** cumple valid title (INV-1) y backend validation (REQ-15) sin depender del frontend.

### AD-3 — Contrato compartido

- **Binds:** frontend y backend.
- **Prevents:** que cada lado defina su propia forma de `Task`.
- **Rule:** `TaskDto` y `CreateTaskDto` viven en `libs/task-contract`. El frontend y el backend importan esos tipos; ninguno los redefine.

### AD-4 — Sin actualización optimista

- **Binds:** el `TaskStore` (S2 a S4).
- **Prevents:** un tablero que muestra un cambio que el backend no guardó.
- **Rule:** el `TaskStore` cambia la lista solo al recibir una respuesta `2xx`. Ante una falla, el `TaskStore` deja la lista igual y setea el mensaje de error.
- **Why:** decisión del usuario en el Quick UX; cumple persistence (INV-2) y REQ-24.

### AD-5 — Estado en un solo lugar

- **Binds:** todo el frontend.
- **Prevents:** components con estado propio que se desincroniza de la lista.
- **Rule:** solo `TaskApi` llama a HTTP. Solo `TaskStore` guarda la lista y los estados de carga y de error. Los components guardan solo estado visual local (texto del title field, tarjeta en delete confirmation).

### AD-6 — Acceso a MongoDB con Mongoose

- **Binds:** `infrastructure/` del backend.
- **Prevents:** queries y tipos de MongoDB fuera de `infrastructure/`.
- **Rule:** el backend accede a MongoDB con `@nestjs/mongoose`. Solo `infrastructure/` importa Mongoose. `MongooseTaskRepository` convierte cada document en una `Task` de `domain/`.
- **Why:** responde NestJS con MongoDB (OQ-2); es el camino documentado de NestJS y mantiene `updatedAt` con la opción `timestamps`.

### AD-7 — UI sin librería de componentes

- **Binds:** todos los components del frontend.
- **Prevents:** un look ajeno a `DESIGN.md` y dependencias de UI sin uso.
- **Rule:** los components usan HTML y SCSS propios. Los tokens de [DESIGN.md](../ux-quick-todo-app/DESIGN.md) se declaran una vez como CSS custom properties globales. El frontend no instala Angular Material ni otra librería de componentes.
- **Why:** responde la pregunta abierta del Quick UX; la pantalla tiene nueve components chicos con tokens ya definidos.

### AD-8 — Estrategia de tests

- **Binds:** los tests de S1 a S4.
- **Prevents:** un AC sin test, y tests que ensucian los datos de la app.
- **Rule:**
  - Los unit tests de `backend` corren sin base de datos y sin MongoDB.
  - Los e2e tests del backend viven en un proyecto Nx aparte y corren solo con `npm run test:backend:e2e`.
  - Los e2e tests del backend llaman a cada endpoint por HTTP contra el MongoDB local, en la database `todo_app_test`.
  - Los e2e tests del backend vacían la collection `tasks` de `todo_app_test` antes de cada test. Ningún test usa la database `todo_app`.
  - Los tests de `ui` cubren `TaskStore` y components con HTTP simulado.
  - Cada test lleva en su nombre el id del AC que cubre.
  - El epic no incluye tests en browser.
- **Why:** cumple app funcionando (OKR-1) y AC test coverage (REQ-26). El usuario decidió correr los e2e contra su MongoDB en Docker, con un comando propio; CI queda diferido. OKR-1 se verifica con `npm test` y `npm run test:backend:e2e`, los dos en verde.

### AD-9 — Proyectos Nx y comandos

- **Binds:** S1, y todo builder que levanta o testea la app.
- **Prevents:** nombres de proyecto y comandos distintos en cada story.
- **Rule:** el workspace tiene cuatro proyectos Nx: `backend` (NestJS), `ui` (Angular), `task-contract` (lib) y el proyecto de e2e tests del backend. El builder de S1 decide el nombre del proyecto de e2e tests. El `package.json` de la raíz define estos scripts:

| Script | Qué hace |
|---|---|
| `npm run start:backend` | Levanta solo `backend` en `:3001`. |
| `npm run start:ui` | Levanta solo `ui` en `:4200`. |
| `npm start` | Levanta `backend` y `ui` juntos. |
| `npm run test:backend` | Corre los unit tests de `backend`, sin coverage. |
| `npm run test:ui` | Corre los tests de `ui`, sin coverage. |
| `npm test` | Corre los unit tests de `backend` y los tests de `ui`, sin coverage. |
| `npm run test:backend:coverage` | Corre los unit tests de `backend` con coverage. |
| `npm run test:ui:coverage` | Corre los tests de `ui` con coverage. |
| `npm run test:coverage` | Corre los unit tests de `backend` y los tests de `ui` con coverage. |
| `npm run test:backend:e2e` | Corre los e2e tests del backend contra el MongoDB local. Ningún otro script los corre. |

- **Why:** decisión del usuario. Cada script delega en un target de Nx.

### AD-10 — Coverage mínimo de 90%

- **Binds:** los tests de `backend` y de `ui` (S1 a S4).
- **Prevents:** código sin tests que pasa desapercibido.
- **Rule:**
  - Los scripts con coverage miden statements, branches, functions y lines.
  - Un script con coverage falla si alguna de las cuatro métricas de su proyecto queda en 90% o menos.
  - Los e2e tests no suman al coverage.
  - Los unit tests de `backend` cubren `domain/`, `application/` y el `TasksController`; usan un `TaskRepository` falso en memoria.
  - El coverage excluye los archivos de test, el bootstrap de cada app (`main.ts`), y en `backend` el schema de Mongoose y `MongooseTaskRepository`. Los e2e tests cubren esos dos archivos.
- **Why:** decisión del usuario. Es un umbral adicional a app funcionando (OKR-1), que el PRD no define.

### AD-11 — Generators de Nx

- **Binds:** S1.
- **Prevents:** un workspace con estilos, test runners o estructura distintos a los de este documento.
- **Rule:** S1 crea el workspace Nx 24.1.1 en la raíz del repo existente, con npm. S1 genera los proyectos en este orden y con estos flags:

```bash
npx nx g @nx/nest:application --name=backend --directory=apps/backend \
  --unitTestRunner=jest --e2eTestRunner=jest \
  --linter=eslint --formatter=prettier --strict=true --useProjectJson=true

npx nx g @nx/angular:application --name=ui --directory=apps/ui \
  --style=scss --routing=false --standalone=true --zoneless=true --ssr=false \
  --bundler=esbuild --unitTestRunner=vitest-angular --e2eTestRunner=none \
  --linter=eslint --formatter=prettier --prefix=app --strict=true \
  --backendProject=backend --port=4200

npx nx g @nx/js:library --name=task-contract --directory=libs/task-contract \
  --bundler=none --unitTestRunner=none --linter=eslint
```

| Flag | Motivo |
|---|---|
| `--style=scss` | Decisión del usuario. |
| `--routing=false` | La app tiene una sola pantalla. |
| `--e2eTestRunner=none` en `ui` | El epic no incluye tests en browser (AD-8). |
| `--e2eTestRunner=jest` en `backend` | Genera el proyecto de e2e tests del backend (AD-8, AD-9). |
| `--backendProject=backend` | Genera `proxy.config.json` para redirigir `/api` al backend. |
| `--bundler=none`, `--unitTestRunner=none` en `task-contract` | La lib contiene solo tipos. |

- **Why:** flags verificados el 2026-12-13 contra los `schema.json` de `@nx/nest`, `@nx/angular` y `@nx/js` 24.1.1. `@nx/nest` exige Node.js 24.9 o posterior para Jest con NestJS 12; la máquina local tiene 24.15.0.

**Verificación contra el PRD.** OKR-1 no tiene bandas numéricas: exige 100% de AC con test en local, que AD-8 cubre. INV-1 queda cubierto por AD-2; INV-2 por AD-4 y AD-5; INV-3 porque ningún endpoint pide credenciales.

## Stack

Versiones verificadas el 2026-12-13 contra el registry de npm y la máquina local.

| Name | Version |
|---|---|
| Node.js | 24.15.0 |
| npm | 11.12.1 |
| `nx`, `@nx/angular`, `@nx/nest`, `@nx/js` | 24.1.1 |
| Angular | 22.2.7 (`~22.2.0`) |
| NestJS | 12.6.3 |
| `@nestjs/mongoose` | 12.0.2 |
| Mongoose | 9.13.4 |
| TypeScript | 6.0.3 |
| Jest | 30.5.2 |
| Vitest, `@vitest/coverage-v8` | 4.1.12 |
| MongoDB server | 5.0 (Docker) |

- **Angular:** el generator `@nx/angular:application` 24.1.1 fija `~22.2.0`; S1 instaló 22.2.7 (`@angular/build` 22.2.8) en lugar de 22.3.3.
- **TypeScript:** Angular 22.2 exige `>=6.0 <6.1`. La última versión en npm (7.0.2) no es compatible.
- **Compatibilidad verificada:** `@nx/angular` 24.1.1 acepta Angular 20 a 22. `@nestjs/mongoose` 12.0.2 acepta NestJS 12 y Mongoose 9. Mongoose 9.13.4 usa el driver `mongodb` 7.9.x.
- **Test runners:** `backend` y su proyecto de e2e tests usan Jest 30.5.2, que instala `@nx/nest`. `ui` usa Vitest 4.1.12 con el executor `@angular/build:unit-test` (`vitest-angular`).
- **Regla para S1:** si un generator de Nx propone una versión distinta a la de esta tabla, S1 usa la del generator y actualiza la tabla.

## Spine impact and deferred

**Spine impact:** ninguno. El epic es standalone; no existe un `arch-spine` padre.

**Diferido a más adelante.**

| Tema | Quién decide | Cuándo se retoma |
|---|---|---|
| CI en GitHub Actions y Azure Pipelines | El usuario | Después de este epic. Requiere un MongoDB que los tests levanten solos (por ejemplo `mongodb-memory-server`); los e2e tests de AD-8 dependen del MongoDB local. |
| Control de concurrencia | El usuario | Cuando la app tenga más de una pestaña o usuario activo. El schema ya guarda `updatedAt` y Mongoose guarda `__v`. |

**Diferido a cada story (`bmad-build`).**

- El comando que inicializa Nx en el repo existente, y el nombre del proyecto de e2e tests del backend (AD-9).
- Lista de components de Angular y sus archivos; organización del SCSS.
- Configuración de los test runners, dentro de los límites de AD-8, AD-10 y AD-11.
- Nombre y forma del error de dominio que AD-2 traduce a `400`.
- S1 confirma que el driver `mongodb` 7.9.x conecta con MongoDB 5.0. Si no conecta, S1 frena y avisa al usuario.

**Documentos upstream.** Este documento responde OQ-1 y OQ-2 del [PRD](../prd-epic-todo-app/prd-epic-todo-app.md#open-questions) y la pregunta abierta del [Quick UX](../ux-quick-todo-app/ux-quick-todo-app.md#open-questions). Esos documentos no se modificaron. El umbral de coverage de AD-10 es una medida nueva que el PRD no lista; el PM decide si la suma al PRD.

## Open questions

Ninguna. Ninguna pregunta técnica bloquea una story.
