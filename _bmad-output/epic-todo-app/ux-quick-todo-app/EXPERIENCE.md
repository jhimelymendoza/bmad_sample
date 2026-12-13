---
name: TO-DO List Web App
status: final
sources:
  - ../prd-epic-todo-app/prd-epic-todo-app.md
updated: 2026-12-13
---

# TO-DO List Web App — Experience

Contrato de comportamiento de la pantalla única. El [PRD](../prd-epic-todo-app/prd-epic-todo-app.md) manda en requisitos; este documento agrega solo lo que el PRD no decide: disposición, controles, textos y estados. Lo visual vive en [DESIGN.md](DESIGN.md). Referencia de composición: [mockups/tablero.html](mockups/tablero.html). Si el mockup contradice este documento, gana este documento.

## Foundation

Una sola pantalla, sin navegación, sin login (INV-3). Navegador de escritorio; mobile está fuera de alcance. Angular. El architecture document decide si se usa una librería de componentes; este contrato y [DESIGN.md](DESIGN.md) valen en los dos casos.

## Layout

Un tablero centrado de 760px de ancho máximo. De arriba hacia abajo:

1. Título de la página.
2. Action error banner (solo cuando hay una falla de acción).
3. Tablero de dos columnas de igual ancho: "Pendientes" a la izquierda, "Completadas" a la derecha.

Cada columna muestra su nombre y la cantidad de `Task` que contiene. El title field es el primer elemento de la columna "Pendientes". Cada `Task` es una task card.

El orden dentro de cada columna es el del PRD (REQ-02, REQ-03). La columna "Completadas" a la derecha es lo que pide REQ-03 (PRD 1.3.0): «in a column, "Completadas", to the right of the "Pendientes" column, ordered by completion date, most recent first»; el usuario lo confirmó sobre el boceto.

## Voice and Tone

Español rioplatense, frases cortas, sin signos de exclamación ni emojis. Los errores dicen qué falló y, si aplica, qué hacer.

| Sí | No |
|---|---|
| "No se pudo agregar la tarea. Probá de nuevo." | "¡Ups! Algo salió mal 😅" |
| "No hay tareas todavía" | "¡Todavía no tenés tareas! Creá la primera" |

## Component Patterns

| Componente | Reglas de comportamiento |
|---|---|
| **Column** | Muestra su nombre y su contador. El contador cambia cuando el backend confirma una acción. Durante la carga el contador queda vacío. |
| **Title field** | Recibe el foco al abrir la página. Enter crea la `Task` (REQ-08 a REQ-12). No hay botón "Agregar". Mientras la creación está en curso, el campo ignora un segundo Enter. Tras crear, queda vacío y con foco (REQ-10). |
| **Character counter** | Siempre visible, formato "0/200" (REQ-13). Desde 180 caracteres cambia al color de alerta. |
| **Task card** | Checkbox a la izquierda, `title` al centro, delete button a la derecha. El `title` ocupa las líneas que necesite; no se corta. El `title` no es clickeable. La tarjeta no se arrastra. |
| **Checkbox** | Un click completa o reabre la `Task` (REQ-16, REQ-18). La tarjeta cambia de columna cuando el backend confirma, no antes (REQ-24). Mientras espera, el checkbox no acepta otro click. |
| **Delete button** | Visible al pasar el mouse por la tarjeta o al enfocarla con el teclado. Un click abre la delete confirmation en la misma tarjeta. |
| **Delete confirmation** | Reemplaza el contenido de la tarjeta; no es una ventana modal (REQ-19). El foco va a "Cancelar". "Borrar" borra la `Task` (REQ-20). "Cancelar" o Escape restauran la tarjeta (REQ-21). Solo una tarjeta a la vez está en confirmación; abrir otra cierra la anterior. |
| **Action error banner** | Aparece sobre el tablero (REQ-23). Muestra un solo mensaje, el de la última falla. Se cierra con su botón "×" o cuando la siguiente acción termina bien. |
| **Empty slot** | Recuadro con un texto, en el lugar de las tarjetas de una columna sin `Task`. |

Sin actualización optimista: el tablero cambia cuando el backend confirma (decisión del usuario).

## State Patterns

| Estado | Qué muestra la pantalla | REQ |
|---|---|---|
| Cargando la lista | Dos skeleton cards en "Pendientes" y una en "Completadas". El title field ya está visible y con foco, pero Enter no crea nada hasta que la carga termina. | REQ-05 |
| Sin ninguna `Task` | Empty slot "No hay tareas todavía" en "Pendientes". Empty slot "Lo que completes aparece acá" en "Completadas". | REQ-04 |
| Falla de carga | Un panel ocupa el lugar de las dos columnas: "No se pudo cargar la lista." y el botón "Reintentar". "Reintentar" vuelve al estado de carga. | REQ-22 |
| Con tareas | Task cards en cada columna; los `title` de "Completadas" van tachados. | REQ-01 a REQ-03, REQ-17 |
| Solo completadas | Empty slot "Nada pendiente" en "Pendientes". | REQ-03 |
| Solo pendientes | Empty slot "Lo que completes aparece acá" en "Completadas". | — |
| Acción en curso | El control usado no acepta otra acción hasta la respuesta. Sin spinner. | — |
| Falla al agregar | Action error banner; el `title` escrito queda en el campo, con foco. | REQ-23, REQ-25 |
| Falla al completar, reabrir o borrar | Action error banner; la tarjeta queda como estaba. | REQ-23, REQ-24 |
| Título vacío + Enter | Nada cambia, sin mensaje. | REQ-11 |
| Límite de 200 | El campo deja de aceptar caracteres; el counter muestra "200/200" en color de alerta. | REQ-12, REQ-13 |

No aplican: offline, permisos, sincronización entre pestañas (REQ-07).

## Microcopy

Textos exactos. El builder los copia tal cual.

| Dónde | Texto |
|---|---|
| Título de la página | "Tareas" |
| Placeholder del title field | "¿Qué hay que hacer?" |
| Ayuda bajo el campo | "Enter para agregar" |
| Character counter | "{n}/200" |
| Nombres de columna | "Pendientes" · "Completadas" |
| Sin ninguna `Task` (en "Pendientes") | "No hay tareas todavía" |
| "Pendientes" vacía con completadas | "Nada pendiente" |
| "Completadas" vacía | "Lo que completes aparece acá" |
| Falla de carga | "No se pudo cargar la lista." |
| Botón de reintento | "Reintentar" |
| Delete confirmation | "¿Borrar “{title}”? Es permanente, no se puede deshacer." |
| Botones de confirmación | "Borrar" · "Cancelar" |
| Falla al agregar | "No se pudo agregar la tarea. Probá de nuevo." |
| Falla al completar | "No se pudo completar la tarea. Probá de nuevo." |
| Falla al reabrir | "No se pudo reabrir la tarea. Probá de nuevo." |
| Falla al borrar | "No se pudo borrar la tarea. Probá de nuevo." |

"No hay tareas todavía" viene del PRD (REQ-04). El resto son propuestas que el usuario vio en el boceto y aceptó en bloque.

## Interaction Primitives

- **Teclado:** Enter en el title field agrega. Tab recorre title field, luego cada tarjeta (checkbox, delete button), primero "Pendientes" y después "Completadas". Espacio activa el checkbox enfocado. Escape cancela la delete confirmation.
- **Mouse:** click en checkbox y en delete button. Nada más es clickeable.
- **Fuera:** arrastrar tarjetas (ni entre columnas ni para reordenar), doble click para editar, deshacer, atajos globales.

Accesibilidad: lo básico que sale gratis con HTML correcto (checkbox real, botones reales, foco visible, banner con `role="alert"`). Sin objetivo WCAG formal.

## Key Flows

Los journeys son los del PRD: capturar (UJ-1), completar y reabrir (UJ-2), borrar (UJ-3). Acá solo el flujo principal con los controles concretos.

### Flow 1 — Capturar y cerrar una tarea

1. El usuario abre la página. El title field tiene el foco; el tablero muestra skeleton cards y luego su contenido.
2. Escribe "Comprar leche" y presiona Enter. El counter marca "13/200" mientras escribe.
3. **Clímax:** "Comprar leche" aparece como primera tarjeta de "Pendientes" y el campo queda vacío y con foco. El usuario puede seguir escribiendo la siguiente tarea sin tocar el mouse.
4. Más tarde, hace click en el checkbox de "Comprar leche". La tarjeta pasa al inicio de "Completadas", tachada.
5. Pasa el mouse por la tarjeta, hace click en el delete button y luego en "Borrar". La tarjeta desaparece.

**Falla:** el backend no responde en el paso 2. Aparece "No se pudo agregar la tarea. Probá de nuevo.", "Comprar leche" sigue escrito en el campo y el tablero no cambia. Otro Enter reintenta.
