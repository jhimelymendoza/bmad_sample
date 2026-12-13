---
title: "TO-DO List Web App"
template: prd-epic
label: "Epic PRD"
version: 1.3.0
status: final
created: "2026-12-13"
updated: "2026-12-13"
sources:
  - ../ux-quick-todo-app/ux-quick-todo-app.md
  - ../ux-quick-todo-app/EXPERIENCE.md
  - ../ux-quick-todo-app/DESIGN.md
  - ../ux-quick-todo-app/mockups/tablero.html
---

# TO-DO List Web App

## Table of Contents

- [Context](#context): problema, alcance, OKR-1, nouns, stack
- [Invariants](#invariants): INV-1 a INV-3
- [Journeys and flows](#journeys-and-flows): UJ-1 a UJ-3, tablero de dos columnas, orden
- [Requirements](#requirements): REQ-01 a REQ-26
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes): casos borde, estados de una Task
- [Instrumentation](#instrumentation): cómo se mide OKR-1
- [Chunky story slice map](#chunky-story-slice-map): S1 a S4, coverage matrix
- [Open questions](#open-questions): OQ-1, OQ-2

## Context

**Problema y para quién.** Proyecto para aprender BMad Method con un caso real y simple. No compite con otras apps de TO-DO. Un solo usuario (el autor), en el navegador de su computadora.

**Fuera de alcance.** Login, usuarios, editar títulos, fechas de vencimiento, categorías, mobile, deploy. Sin drag and drop: las tarjetas no se arrastran, ni entre columnas ni para reordenar; una `Task` se completa y se reabre con su checkbox.

**Key results.**

- **OKR-1 — App funcionando:** la app corre en local y el 100% de los acceptance criteria (AC) de las user stories de este epic se cumplen. Medición: tests automatizados en el backend y en el frontend que cubren cada AC; todos pasan en local.

**Nouns.** `Task`: `title` (máximo 200 caracteres), estado `completed` o no, fecha de creación, fecha en que se completó.

**Systems.** Monorepo Nx; frontend Angular; backend NestJS con DDD (simple); MongoDB. Todo corre en la computadora del usuario. MongoDB ya corre en esa máquina y lo levanta el usuario; la app se conecta a `mongodb://localhost:27017`.


## Invariants

- **INV-1 — Valid title:** The system shall store only `Task` records with a `title` of 1 to 200 characters.
- **INV-2 — Persistence:** The system shall display only `Task` records stored in the database.
- **INV-3 — No authentication:** The system shall operate without user login.

## Journeys and flows

El protagonista de todos los journeys es el único usuario de la app, en el navegador de su computadora.

**Tablero y orden.** La pantalla es un tablero de dos columnas, al estilo de Trello: "Pendientes" a la izquierda y "Completadas" a la derecha (diseño en [Quick UX](../ux-quick-todo-app/ux-quick-todo-app.md)). En "Pendientes", las `Task` van de la más nueva a la más vieja por fecha de creación. En "Completadas", de la completada más recientemente a la más antigua. Al desmarcar una `Task`, vuelve a su lugar original en "Pendientes" según su fecha de creación.

### UJ-1 — Capturar una tarea

1. El usuario abre la página. Si no hay ninguna `Task`, la app muestra el mensaje "No hay tareas todavía". (REQ-01, REQ-04, REQ-05)
2. El usuario escribe "Comprar leche" en el campo de título y presiona Enter. (REQ-08, REQ-09, REQ-12, REQ-13)
3. La app muestra "Comprar leche" como primera tarjeta de la columna "Pendientes". (REQ-02)
4. La app limpia el campo y lo deja listo para la siguiente `Task`. (REQ-10)
5. El usuario recarga la página y "Comprar leche" sigue en "Pendientes". (REQ-06)

### UJ-2 — Completar y reabrir una tarea

1. El usuario marca el checkbox de "Comprar leche". (REQ-16)
2. La app muestra "Comprar leche" tachada y la mueve al inicio de la columna "Completadas", a la derecha de "Pendientes". (REQ-03, REQ-17)
3. El usuario desmarca el checkbox de "Comprar leche". (REQ-18)
4. La app la muestra sin tachar, de vuelta en su lugar original en la columna "Pendientes". (REQ-02)
5. El usuario recarga la página y cada `Task` conserva su estado y su posición. (REQ-06)

### UJ-3 — Borrar una tarea

1. El usuario pide borrar "Comprar leche".
2. La app pide confirmación y avisa que el borrado es permanente. (REQ-19)
3. El usuario confirma y la app quita "Comprar leche" del tablero. No hay forma de deshacer. (REQ-20)
4. Flujo alterno: el usuario cancela y la `Task` queda como estaba. (REQ-21)
5. El usuario recarga la página y "Comprar leche" no vuelve. (REQ-06)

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

## Rules, edge cases and failure modes

| Caso | Qué hace la app | REQ |
|---|---|---|
| Título vacío o con solo espacios | No agrega la `Task`; sin mensaje de error | REQ-08, REQ-11 |
| Espacios al inicio o al final del título | Los recorta antes de guardar | REQ-08 |
| Más de 200 caracteres | El campo no deja escribir más de 200; muestra un contador ("187/200") | REQ-12, REQ-13, REQ-15 |
| Dos `Task` con el mismo título | Se permite | REQ-14 |
| La lista no carga (backend o MongoDB caídos) | Mensaje de error con botón para reintentar | REQ-22 |
| Falla al agregar, completar, reabrir o borrar | Mensaje de error; la lista queda igual; el texto escrito no se pierde | REQ-23, REQ-24, REQ-25 |
| Mientras carga la lista | Indicador de carga; no muestra "No hay tareas todavía" | REQ-05 |
| La app abierta en dos pestañas | Cada pestaña se actualiza al recargar; sin sincronización en vivo. Una acción sobre una `Task` ya borrada en otra pestaña cae en la falla de acción | REQ-07, REQ-23 |
| Cancelar la confirmación de borrado | La `Task` queda como estaba | REQ-21 |

```mermaid
stateDiagram-v2
    [*] --> Pending: crear
    Pending --> Completed: marcar
    Completed --> Pending: desmarcar
    Pending --> [*]: borrar (con confirmación)
    Completed --> [*]: borrar (con confirmación)
```

Estados de una `Task`.

## Instrumentation

| Qué prueba | Señal | Dónde se lee | Quién la lee |
|---|---|---|---|
| App funcionando (OKR-1) | Todos los tests automatizados de backend y frontend pasan, y cada AC tiene al menos un test (REQ-26) | Resultado del test run en la terminal, en local | El usuario |

Cada test lleva en su nombre el id del AC que cubre y la descripción de lo que comprueba (por ejemplo, "AC-2: no agrega una `Task` con título vacío"), para poder revisar que ningún AC quedó sin test.

## Chunky story slice map

| Story | Resultado | Journey |
|---|---|---|
| **S1 — Setup + lista vacía** | El monorepo (Nx, Angular, NestJS, MongoDB) corre en local. El usuario abre la página y ve "No hay tareas todavía", con indicador de carga y con mensaje de error y reintento si la lista no carga. | UJ-1, paso 1 |
| **S2 — Capturar tareas y verlas en el tablero** | El usuario agrega `Task` con Enter y las ve en la columna "Pendientes", con el orden y las validaciones del título. La lista sobrevive a la recarga. Incluye la falla de creación. | UJ-1, pasos 2 a 5 |
| **S3 — Completar y reabrir** | El usuario marca y desmarca el checkbox de una `Task`; las completadas se ven tachadas en la columna "Completadas", a la derecha de "Pendientes", con el orden definido. Sin drag and drop. Incluye las fallas de completar y reabrir. | UJ-2 |
| **S4 — Borrar** | El usuario borra una `Task` con confirmación de borrado permanente, o cancela. Incluye la falla de borrar. | UJ-3 |

Cada story incluye sus tests automatizados de backend y frontend, uno o más por AC.

**100% REQ Coverage Matrix**

| Item | Story |
|---|---|
| REQ-04, REQ-05, REQ-22 | S1 |
| REQ-01, REQ-02, REQ-06, REQ-07 | S2 |
| REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-13, REQ-14, REQ-15, REQ-25 | S2 |
| REQ-03, REQ-16, REQ-17, REQ-18 | S3 |
| REQ-19, REQ-20, REQ-21 | S4 |
| REQ-23, REQ-24 | S2 (crear), S3 (completar, reabrir), S4 (borrar) |
| REQ-26 (OKR-1) | S1, S2, S3, S4 (cada story cubre sus propios AC) |
| INV-1 | S2 |
| INV-2 | S2; S3 y S4 lo mantienen |
| INV-3 | S1 |

Sin items sin cubrir: 26 de 26 REQ, 1 de 1 medición OKR, 3 de 3 INV.

## Open questions

Para el architecture document:

| Id | Pregunta | Dónde se resuelve | Cuándo se necesita | Bloquea |
|---|---|---|---|---|
| **OQ-1 — DDD en NestJS** | Cómo aplicar DDD simple en el backend NestJS (capas y módulos). | Architecture document | Antes de empezar S1 | S1 y, con ella, todos los REQ |
| **OQ-2 — NestJS con MongoDB** | Cómo conectar NestJS con MongoDB. | Architecture document | Antes de empezar S1 | S1 y, con ella, todos los REQ |

Para el diseño de la pantalla: ninguna. El diseño está en [Quick UX](../ux-quick-todo-app/ux-quick-todo-app.md).
