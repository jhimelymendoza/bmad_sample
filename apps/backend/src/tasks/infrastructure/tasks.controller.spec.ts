import { BadRequestException, NotFoundException } from '@nestjs/common';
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

  it('AC-2.8: POST /api/tasks devuelve el TaskDto de la Task creada, con el title con trim', async () => {
    const dto = await controllerWith([]).create({ title: '  Comprar leche  ' });

    expect(dto).toEqual({
      id: expect.any(String),
      title: 'Comprar leche',
      completed: false,
      createdAt: expect.any(String),
      completedAt: null,
    });
    expect(new Date(dto.createdAt).toISOString()).toBe(dto.createdAt);
  });

  it.each([
    ['vacío', ''],
    ['de solo espacios', '   '],
    ['de 201 caracteres', 'a'.repeat(201)],
  ])(
    'AC-2.16, AC-2.17: POST /api/tasks con un title %s lanza BadRequestException y no guarda nada',
    async (_case, title) => {
      const controller = controllerWith([]);

      await expect(controller.create({ title })).rejects.toThrow(
        BadRequestException,
      );
      await expect(controller.list()).resolves.toEqual([]);
    },
  );

  it.each([
    ['{}', {}],
    ['ausente', undefined],
    ['null', null],
  ])(
    'AC-2.28: POST /api/tasks con body %s lanza BadRequestException',
    async (_case, body) => {
      await expect(controllerWith([]).create(body)).rejects.toThrow(
        BadRequestException,
      );
    },
  );

  it('AC-2.8: POST /api/tasks no convierte en 400 un error que no es del title', async () => {
    const failure = new Error('MongoDB caído');
    const controller = new TasksController(
      new TasksService({
        findAll: async () => [],
        add: async () => {
          throw failure;
        },
        findById: async () => null,
        save: async () => undefined,
        remove: async () => false,
      }),
    );

    await expect(controller.create({ title: 'Comprar leche' })).rejects.toBe(
      failure,
    );
  });

  // ---- Story 3: completar y reabrir ----

  const pendingTask = () =>
    new Task('1', 'Comprar leche', new Date('2026-12-01T10:00:00.000Z'), null);
  const completedTask = () =>
    new Task(
      '1',
      'Comprar leche',
      new Date('2026-12-01T10:00:00.000Z'),
      new Date('2026-12-02T10:00:00.000Z'),
    );

  it('AC-3.2: POST /api/tasks/:id/complete devuelve el TaskDto con completed true y completedAt ISO 8601', async () => {
    const controller = controllerWith([pendingTask()]);

    const dto = await controller.complete('1');

    expect(dto).toEqual({
      id: '1',
      title: 'Comprar leche',
      completed: true,
      createdAt: '2026-12-01T10:00:00.000Z',
      completedAt: expect.any(String),
    });
    expect(new Date(dto.completedAt as string).toISOString()).toBe(
      dto.completedAt,
    );
    await expect(controller.list()).resolves.toEqual([dto]);
  });

  it('AC-3.7: POST /api/tasks/:id/reopen devuelve el TaskDto con completed false y completedAt null', async () => {
    const controller = controllerWith([completedTask()]);

    const dto = await controller.reopen('1');

    expect(dto).toEqual({
      id: '1',
      title: 'Comprar leche',
      completed: false,
      createdAt: '2026-12-01T10:00:00.000Z',
      completedAt: null,
    });
    await expect(controller.list()).resolves.toEqual([dto]);
  });

  it('AC-3.15: POST /api/tasks/:id/complete sobre una completada conserva el completedAt original', async () => {
    const dto = await controllerWith([completedTask()]).complete('1');

    expect(dto.completed).toBe(true);
    expect(dto.completedAt).toBe('2026-12-02T10:00:00.000Z');
  });

  it('AC-3.16: POST /api/tasks/:id/reopen sobre una pendiente la devuelve sin cambios', async () => {
    const dto = await controllerWith([pendingTask()]).reopen('1');

    expect(dto).toEqual({
      id: '1',
      title: 'Comprar leche',
      completed: false,
      createdAt: '2026-12-01T10:00:00.000Z',
      completedAt: null,
    });
  });

  it.each(['no-existe', 'abc'])(
    'AC-3.17: completar y reabrir con el id "%s" lanzan NotFoundException',
    async (id) => {
      const controller = controllerWith([pendingTask()]);

      await expect(controller.complete(id)).rejects.toThrow(NotFoundException);
      await expect(controller.reopen(id)).rejects.toThrow(NotFoundException);
    },
  );

  it('AC-3.17: completar y reabrir no convierten en 404 un error que no es TaskNotFoundError', async () => {
    const failure = new Error('MongoDB caído');
    const controller = new TasksController(
      new TasksService({
        findAll: async () => [],
        add: async () => pendingTask(),
        findById: async () => {
          throw failure;
        },
        save: async () => undefined,
        remove: async () => false,
      }),
    );

    await expect(controller.complete('1')).rejects.toBe(failure);
    await expect(controller.reopen('1')).rejects.toBe(failure);
  });

  // ---- Story 4: borrar ----

  it('AC-4.8: DELETE /api/tasks/:id borra la Task y no devuelve body', async () => {
    const controller = controllerWith([pendingTask()]);

    await expect(controller.delete('1')).resolves.toBeUndefined();

    await expect(controller.list()).resolves.toEqual([]);
  });

  it.each(['no-existe', 'abc'])(
    'AC-4.15: DELETE /api/tasks/%s lanza NotFoundException y no borra nada',
    async (id) => {
      const controller = controllerWith([pendingTask()]);

      await expect(controller.delete(id)).rejects.toThrow(NotFoundException);
      await expect(controller.list()).resolves.toHaveLength(1);
    },
  );

  it('AC-4.15: borrar no convierte en 404 un error que no es TaskNotFoundError', async () => {
    const failure = new Error('MongoDB caído');
    const controller = new TasksController(
      new TasksService({
        findAll: async () => [],
        add: async () => pendingTask(),
        findById: async () => null,
        save: async () => undefined,
        remove: async () => {
          throw failure;
        },
      }),
    );

    await expect(controller.delete('1')).rejects.toBe(failure);
  });
});
