- source_plan: `_bmad-output/backlog/bug-cursor-del-checkbox-parpadea-y-no-muestra-la-manito-plan.md`
  summary: `EXPERIENCE.md` (Mouse) dice que solo el checkbox y el delete button son clickeables; desde el fix del cursor, una zona de 28 × 28 px alrededor del checkbox también completa o reabre la `Task`.
  evidence: `apps/ui/src/app/task-card.ts` envuelve el checkbox en un `label` con 5 px de padding; medido en Chrome 159, un click en la esquina de esa zona envía el request.
