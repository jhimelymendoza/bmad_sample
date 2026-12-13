# TO-DO List Web App

Una web app de tareas para un solo usuario. El tablero tiene dos columnas, "Pendientes" y "Completadas", y permite capturar, completar, reabrir y borrar tareas. Es un proyecto hobby para aprender [BMad Method](https://github.com/bmad-code-org/BMAD-METHOD); todo corre en local.

![img.png](img.png)

## Stack

- Monorepo [Nx](https://nx.dev)
- `ui`: Angular, sin librería de componentes
- `backend`: NestJS
- Base de datos: MongoDB
- `task-contract`: lib con los tipos que comparten `ui` y `backend`

## Requisitos

- Node.js 24 y npm
- MongoDB corriendo en `localhost:27017` (por ejemplo, en Docker)

## Cómo levantar la app

```bash
npm install
npm start
```

`npm start` levanta los dos proyectos:

| Proyecto | URL | Notas |
| --- | --- | --- |
| `ui` | http://localhost:4200 | Redirige `/api` al backend |
| `backend` | http://localhost:3001/api | Usa la database `todo_app` |

Para levantar uno solo: `npm run start:ui` o `npm run start:backend`.

### Variables de entorno del backend

| Variable | Default |
| --- | --- |
| `PORT` | `3001` |
| `MONGODB_URI` | `mongodb://localhost:27017/todo_app` |

Si cambiás `PORT`, cambiá también el destino en `apps/ui/proxy.conf.json`.

## Tests

| Comando | Qué corre |
| --- | --- |
| `npm test` | Unit tests de `backend` y `ui` |
| `npm run test:backend` | Unit tests de `backend`, sin base de datos |
| `npm run test:ui` | Tests de `ui`, con HTTP simulado |
| `npm run test:coverage` | Los mismos tests, con el umbral de coverage de 90% |
| `npm run test:backend:e2e` | E2E tests del backend por HTTP, contra el MongoDB local |

Los e2e tests usan la database `todo_app_test` y el puerto `3100`, y vacían la collection `tasks` antes de cada test. Ningún test toca la database `todo_app`.

El nombre de cada test lleva el id del acceptance criterion que cubre, por ejemplo `AC-3.1`.

## API

Todas las rutas cuelgan de `/api`. No hay login.

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `GET` | `/api/tasks` | Lista todas las tareas |
| `POST` | `/api/tasks` | Crea una tarea pendiente; el `title` va de 1 a 200 caracteres |
| `POST` | `/api/tasks/:id/complete` | Completa una tarea |
| `POST` | `/api/tasks/:id/reopen` | Reabre una tarea |
| `DELETE` | `/api/tasks/:id` | Borra una tarea, de forma permanente |

## Estructura

```
apps/
  ui/            Angular: el tablero
  backend/       NestJS: el module tasks
  backend-e2e/   E2E tests del backend
libs/
  task-contract/ Tipos compartidos entre ui y backend
_bmad/           BMad Method: skills y scripts
_bmad-output/    PRD, UX, arquitectura y tickets
```

## Documentación del producto

Los documentos de BMad viven en `_bmad-output/`:

- [Epic](_bmad-output/epic-todo-app/epic-todo-app.md): requirements, invariants y alcance
- [PRD](_bmad-output/epic-todo-app/prd-epic-todo-app/prd-epic-todo-app.md)
- [UX](_bmad-output/epic-todo-app/ux-quick-todo-app/ux-quick-todo-app.md), con [`EXPERIENCE.md`](_bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md) y [`DESIGN.md`](_bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md)
- [Arquitectura](_bmad-output/epic-todo-app/arch-epic-todo-app/arch-epic-todo-app.md)
- [Stories](_bmad-output/epic-todo-app/tickets/) y [backlog](_bmad-output/backlog/)

## Estadísticas del proyecto

Foto al 2026-12-13.

**Documentación en `_bmad-output/`, como libro**

| Medida | Valor |
| --- | --- |
| Archivos | 22 (18 Markdown, 3 HTML, 1 TOML) |
| Palabras en los 18 Markdown | 26.700 |
| Páginas de un libro convencional | unas 90, a 300 palabras por página |

Los mockups HTML y el `tickets.toml` no entran en la cuenta de páginas: son casi todo código.

**Gasto en Claude Code**

| Medida | Valor |
| --- | --- |
| Sesiones | 13, más 12 subagentes |
| Período | 2026-12-12 a 2026-12-13 |
| Modelo | `claude-fable-5-2` |
| Requests al modelo | 497 |
| Tokens de salida | 567.823 |
| Tokens de entrada sin cache | 1.178 |
| Tokens escritos al cache | 3.162.433 |
| Tokens leídos del cache | 54.285.027 |
| Total de tokens | 58.016.461 |

Los tokens salen de los registros locales de Claude Code para este proyecto. Casi todo el total es contexto releído del cache en cada request, que se cobra a una fracción del precio de entrada. El costo en dinero no está calculado.

## Fuera de alcance

Login y usuarios, editar el título de una tarea, fechas de vencimiento, categorías, mobile, deploy, drag and drop, sincronización en vivo entre pestañas y tema oscuro.
