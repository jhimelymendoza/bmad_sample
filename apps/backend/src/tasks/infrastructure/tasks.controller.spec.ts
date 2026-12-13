import { BadRequestException } from '@nestjs/common';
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
      }),
    );

    await expect(controller.create({ title: 'Comprar leche' })).rejects.toBe(
      failure,
    );
  });
});
