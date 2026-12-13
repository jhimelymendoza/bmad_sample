---
title: 'El cursor sobre el checkbox de la task card parpadea y no muestra la manito'
type: bugfix
ticket: '1'
created: '2026-12-13'
status: built
baseline_revision: '93bb01ff63169d6438c8247365b1a4df8946ce6b'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/epic-todo-app/ux-quick-todo-app/EXPERIENCE.md
  - _bmad-output/epic-todo-app/ux-quick-todo-app/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** BUG-01, BUG-02, BUG-03, BUG-04, BUG-05, BUG-06, BUG-07

**Problem:** La zona con manito del checkbox de la task card es solo el círculo de 18 px. Las esquinas de su caja dan flecha y el `title`, a 8 px, da cursor de texto, así que el cursor cambia de forma al mover el mouse por el borde del círculo. Con el mouse quieto en el centro la manito es fija, y el delete button no tiene el defecto (confirmado por el usuario, 2026-12-13).

**Approach:** Rodear el checkbox con una zona cuadrada, más grande que el círculo, que muestra la manito y completa o reabre la `Task` con un click. El círculo de `DESIGN.md` y la posición de los elementos de la tarjeta no cambian.

</frozen-after-approval>

## Implementation Notes

Ruta oneshot: el cambio toca el template y los estilos de un solo component, más sus tests; son menos de 100 líneas.

Causa medida en Chrome 159 contra `localhost:4200`, con `document.elementFromPoint` sobre una grilla de 2 px alrededor del checkbox: dentro de la caja de 18 × 18 px solo el círculo devuelve el checkbox (`cursor: pointer`); las cuatro esquinas devuelven la task card (`cursor: auto`).

Decisiones:

- La zona de click es un `label` que envuelve al checkbox: un click en la zona llega al checkbox como un click nativo, sin handler nuevo. El `toggle` y el `TaskStore` no cambian.
- La zona mide 28 × 28 px (5 px de padding por lado). El margen negativo compensa el padding, así que la tarjeta mide lo mismo y el círculo y el `title` quedan en el mismo lugar. Quedan 3 px libres entre la zona y el `title`.
- El padding de la zona es una variable local del component, no un token de `styles.scss`: `DESIGN.md` no define una zona de click.

Archivos: `apps/ui/src/app/task-card.ts`, `apps/ui/src/app/task-card.scss`, `apps/ui/src/app/app.spec.ts`.

Sorpresa: el test de AC-3.18 exigía que el checkbox fuera el primer hijo de la tarjeta. Ahora exige que el primer hijo sea la zona de click y que la zona tenga solo al checkbox; el checkbox sigue a la izquierda del `title`.

Verificación hecha (2026-12-13):

- `npx nx test ui --coverage`: 148 tests pasan; coverage 99,2% statements, 100% branches, 96,82% functions, 100% lines.
- `npx nx lint ui`: sin errores.
- Chrome 159, `localhost:4200`, grilla de `elementFromPoint`: toda la zona de 28 × 28 px devuelve `cursor: pointer`, en "Pendientes" y en "Completadas". La tarjeta sigue en 324 × 41 px; el círculo y el `title` no se movieron.
- Chrome 159: un click en una esquina de la zona envía un solo `POST /api/tasks/:id/complete`; otro, un solo `POST /api/tasks/:id/reopen`. La `Task` de prueba quedó como estaba.
- BUG-06 queda pendiente: lo hace el usuario.

## Plan Change Log

## Review Triage Log

Pasada 1 (quick), 2026-12-13 — high 0, medium 0, low 3, false 1, maybe-false 0.

- false — "BUG-06 no se cumplió": no es un defecto del cambio. BUG-06 es el paso manual del usuario (`hitl: true` en el ticket) y queda pendiente hasta que lo haga.
- low, rechazado — los tests de BUG-05 no fijan el `cursor: pointer` ni el padding de la zona: jsdom no calcula layout ni ve el cursor; el ticket ya asigna esa parte a BUG-06. Los tests fallan sin el fix, como pide BUG-05.
- low, defer — `EXPERIENCE.md` dice "Mouse: click en checkbox y en delete button. Nada más es clickeable", y ahora un borde de 5 px alrededor del círculo también completa o reabre. El Intent lo autoriza; corregir el texto es editar un spec. Anotado en `_bmad-output/epic-todo-app/deferred-work.md`.
- low, rechazado — entre la zona y el `title` quedan 3 px con flecha, antes del cursor de texto: está fuera del checkbox y BUG-01 y BUG-02 se cumplen. Llevar la zona hasta el `title` agranda el área clickeable hacia el texto; es una decisión del usuario, que puede mirar ese borde en BUG-06.

## Verification

**Commands:**
- `npx nx test ui` -- expected: todos los tests pasan, incluidos los nuevos de BUG-04 y BUG-05
- `npm run test:ui:coverage` -- expected: pasa con el umbral de AD-10
- `npx nx lint ui` -- expected: sin errores

**Manual checks (if no CLI):**
- En Chrome, contra `http://localhost:4200`: `document.elementFromPoint` sobre una grilla alrededor del checkbox devuelve un elemento con `cursor: pointer` en toda la zona cuadrada, en "Pendientes" y en "Completadas".
- BUG-06: el usuario pasa el mouse por el checkbox en las dos columnas y confirma la manito, sin parpadeo.
