import { Task } from './task';

describe('Task', () => {
  it('AC-1.10: una Task sin completedAt está pendiente', () => {
    const task = new Task(
      '1',
      'Comprar leche',
      new Date('2026-12-01T10:00:00.000Z'),
      null,
    );

    expect(task.completed).toBe(false);
  });

  it('AC-1.10: una Task con completedAt está completada', () => {
    const task = new Task(
      '1',
      'Comprar leche',
      new Date('2026-12-01T10:00:00.000Z'),
      new Date('2026-12-02T10:00:00.000Z'),
    );

    expect(task.completed).toBe(true);
  });
});
