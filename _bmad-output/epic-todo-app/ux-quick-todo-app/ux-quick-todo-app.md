---
title: "TO-DO List Web App — Quick UX"
template: ux-quick
label: "Quick UX Spec"
version: 1.0.0
category: ux-product
status: final
created: "2026-12-13"
updated: "2026-12-13"
sources:
  - ../epic-todo-app.md
  - ../prd-epic-todo-app/prd-epic-todo-app.md
---

# TO-DO List Web App — Quick UX

## Table of Contents

- [Goal and surfaces](#goal-and-surfaces): pantalla única, escritorio, contratos
- [Key flow](#key-flow): capturar, completar, borrar; falla al agregar
- [States and microcopy](#states-and-microcopy): estados cubiertos, textos
- [Visual direction and mockups](#visual-direction-and-mockups): tablero de dos columnas, mockup
- [Open questions](#open-questions): librería de componentes, para el arquitecto

## Goal and surfaces

Diseñar la pantalla única del epic [TO-DO List Web App](../epic-todo-app.md) según su [PRD](../prd-epic-todo-app/prd-epic-todo-app.md). Proyecto hobby, un solo usuario, navegador de escritorio.

- **Superficie:** una pantalla con un tablero de dos columnas, "Pendientes" y "Completadas".
- **Contrato de comportamiento:** [EXPERIENCE.md](EXPERIENCE.md). Gana sobre el mockup si hay conflicto.
- **Contrato visual:** [DESIGN.md](DESIGN.md).

## Key flow

Detalle en [EXPERIENCE.md → Key Flows](EXPERIENCE.md#key-flows).

1. El usuario abre la página; el title field, arriba de "Pendientes", ya tiene el foco.
2. Escribe "Comprar leche" y presiona Enter.
3. **Clímax:** la tarea aparece como primera tarjeta de "Pendientes" y el campo queda vacío y con foco, listo para la siguiente.
4. Marca el checkbox: la tarjeta pasa a "Completadas", tachada.
5. Click en el delete button de la tarjeta, luego "Borrar" en la confirmación que aparece en la misma tarjeta.

**Falla:** si agregar falla, aparece el action error banner, el texto queda en el campo y el tablero no cambia.

Decisiones que el usuario aceptó sobre el boceto: confirmación de borrado dentro de la tarjeta (sin ventana modal), solo Enter para agregar (sin botón), sin arrastrar tarjetas.

## States and microcopy

Tabla completa en [EXPERIENCE.md → State Patterns](EXPERIENCE.md#state-patterns) y textos exactos en [EXPERIENCE.md → Microcopy](EXPERIENCE.md#microcopy).

| Estado | Resumen |
|---|---|
| Cargando | Skeleton cards en las dos columnas |
| Sin tareas | "No hay tareas todavía" en "Pendientes" |
| Columna vacía | "Nada pendiente" o "Lo que completes aparece acá" |
| Falla de carga | "No se pudo cargar la lista." + "Reintentar" |
| Falla de acción | Banner sobre el tablero; nada más cambia |
| Éxito | Sin mensaje: el tablero cambia y eso es la confirmación |

## Visual direction and mockups

El usuario pidió un tablero al estilo de Trello. Se tomó la estructura (columnas y tarjetas) con una piel propia: fondo verde profundo, columnas color arena, tarjetas blancas. Tokens en [DESIGN.md](DESIGN.md).

- [mockups/tablero.html](mockups/tablero.html): mockup interactivo de la pantalla, con selector de estado (con tareas, vacía, cargando, falla de carga, falla al agregar).

Se descartaron tres direcciones de lista en una columna (Cuaderno, Terminal, Bloque); sus bocetos quedan en `.working/`.

## Open questions

| Pregunta | Quién decide | Cuándo |
|---|---|---|
| ¿Librería de componentes en Angular, o HTML y CSS propios? | Arquitecto, en el architecture document | Antes de la story de setup (S1) |

No bloquea este documento: el comportamiento y los tokens valen en los dos casos.

Decisión del usuario que el architecture document debe respetar: sin actualización optimista; el tablero cambia cuando el backend confirma.
