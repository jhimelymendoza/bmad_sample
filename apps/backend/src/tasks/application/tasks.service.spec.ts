import { Task } from '../domain/task';
import { InMemoryTaskRepository } from '../testing/in-memory-task.repository';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
  it('AC-1.10: list() devuelve una lista vacía si no hay ninguna Task', async () => {
    const service = new TasksService(new InMemoryTaskRepository());

    await expect(service.list()).resolves.toEqual([]);
  });

  it('AC-1.10: list() devuelve todas las Task del repository', async () => {
    const tasks = [
      new Task(
        '1',
        'Comprar leche',
        new Date('2026-12-01T10:00:00.000Z'),
        null,
      ),
      new Task(
        '2',
        'Crear el monorepo Nx',
        new Date('2026-12-01T09:00:00.000Z'),
        new Date('2026-12-02T10:00:00.000Z'),
      ),
    ];
    const service = new TasksService(new InMemoryTaskRepository(tasks));

    await expect(service.list()).resolves.toEqual(tasks);
  });
});
