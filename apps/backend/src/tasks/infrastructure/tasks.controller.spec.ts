import { TasksService } from '../application/tasks.service';
import { Task } from '../domain/task';
import { InMemoryTaskRepository } from '../testing/in-memory-task.repository';
import { TasksController } from './tasks.controller';

function controllerWith(tasks: Task[]): TasksController {
  return new TasksController(
    new TasksService(new InMemoryTaskRepository(tasks)),
  );
}

describe('TasksController', () => {
  it('AC-1.10: GET /api/tasks devuelve [] si no hay ninguna Task', async () => {
    await expect(controllerWith([]).list()).resolves.toEqual([]);
  });

  it('AC-1.10: GET /api/tasks arma un TaskDto por cada Task y calcula completed desde completedAt', async () => {
    const controller = controllerWith([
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
    ]);

    await expect(controller.list()).resolves.toEqual([
      {
        id: '1',
        title: 'Comprar leche',
        completed: false,
        createdAt: '2026-12-01T10:00:00.000Z',
        completedAt: null,
      },
      {
        id: '2',
        title: 'Crear el monorepo Nx',
        completed: true,
        createdAt: '2026-12-01T09:00:00.000Z',
        completedAt: '2026-12-02T10:00:00.000Z',
      },
    ]);
  });
});
