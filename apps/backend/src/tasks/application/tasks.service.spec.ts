import { InvalidTitleError } from '../domain/invalid-title.error';
import { Task } from '../domain/task';
import { TaskNotFoundError } from '../domain/task-not-found.error';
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

  it('AC-2.8: create() guarda una Task pendiente con el title con trim y la devuelve', async () => {
    const repository = new InMemoryTaskRepository();
    const service = new TasksService(repository);

    const created = await service.create('  Comprar leche  ');

    expect(created.title).toBe('Comprar leche');
    expect(created.completed).toBe(false);
    expect(created.completedAt).toBeNull();
    expect(created.createdAt).toBeInstanceOf(Date);
    await expect(repository.findAll()).resolves.toEqual([created]);
  });

  it('AC-2.15: create() acepta dos Task con el mismo title', async () => {
    const repository = new InMemoryTaskRepository();
    const service = new TasksService(repository);

    const first = await service.create('Comprar leche');
    const second = await service.create('Comprar leche');

    expect(second.id).not.toBe(first.id);
    const stored = await repository.findAll();
    expect(stored.map((task) => task.title)).toEqual([
      'Comprar leche',
      'Comprar leche',
    ]);
  });

  it.each([
    ['vacío', ''],
    ['de solo espacios', '   '],
    ['de 201 caracteres', 'a'.repeat(201)],
  ])(
    'AC-2.16, AC-2.17: create() rechaza un title %s y no guarda ninguna Task',
    async (_case, title) => {
      const repository = new InMemoryTaskRepository();
      const service = new TasksService(repository);

      await expect(service.create(title)).rejects.toThrow(InvalidTitleError);
      await expect(repository.findAll()).resolves.toEqual([]);
    },
  );

  it('AC-2.28, AC-2.17: create() rechaza un title ausente y no guarda ninguna Task', async () => {
    const repository = new InMemoryTaskRepository();
    const service = new TasksService(repository);

    await expect(service.create(undefined)).rejects.toThrow(InvalidTitleError);
    await expect(repository.findAll()).resolves.toEqual([]);
  });

  // ---- Story 3: completar y reabrir ----

  const createdAt = new Date('2026-12-01T10:00:00.000Z');
  const completedAt = new Date('2026-12-02T10:00:00.000Z');
  const pendingTask = () => new Task('1', 'Comprar leche', createdAt, null);
  const completedTask = () =>
    new Task('1', 'Comprar leche', createdAt, completedAt);

  it('AC-3.2: complete() guarda la Task con la fecha actual como completedAt y la devuelve', async () => {
    const repository = new InMemoryTaskRepository([pendingTask()]);
    const service = new TasksService(repository);
    const before = Date.now();

    const done = await service.complete('1');

    expect(done.completed).toBe(true);
    expect(done.completedAt?.getTime()).toBeGreaterThanOrEqual(before);
    expect(done.completedAt?.getTime()).toBeLessThanOrEqual(Date.now());
    expect(done.title).toBe('Comprar leche');
    expect(done.createdAt).toBe(createdAt);
    await expect(repository.findAll()).resolves.toEqual([done]);
  });

  it('AC-3.7: reopen() guarda la Task con completedAt null y la devuelve', async () => {
    const repository = new InMemoryTaskRepository([completedTask()]);
    const service = new TasksService(repository);

    const reopened = await service.reopen('1');

    expect(reopened.completed).toBe(false);
    expect(reopened.completedAt).toBeNull();
    expect(reopened.createdAt).toBe(createdAt);
    await expect(repository.findAll()).resolves.toEqual([reopened]);
  });

  it('AC-3.15: complete() sobre una completada conserva el completedAt original y no guarda nada', async () => {
    const stored = completedTask();
    const repository = new InMemoryTaskRepository([stored]);
    const save = jest.spyOn(repository, 'save');

    const done = await new TasksService(repository).complete('1');

    expect(done).toBe(stored);
    expect(done.completedAt).toBe(completedAt);
    expect(save).not.toHaveBeenCalled();
  });

  it('AC-3.16: reopen() sobre una pendiente la devuelve sin cambios y no guarda nada', async () => {
    const stored = pendingTask();
    const repository = new InMemoryTaskRepository([stored]);
    const save = jest.spyOn(repository, 'save');

    const reopened = await new TasksService(repository).reopen('1');

    expect(reopened).toBe(stored);
    expect(save).not.toHaveBeenCalled();
  });

  it.each(['no-existe', 'abc'])(
    'AC-3.17: complete() y reopen() con el id "%s" lanzan TaskNotFoundError y no guardan nada',
    async (id) => {
      const stored = pendingTask();
      const repository = new InMemoryTaskRepository([stored]);
      const save = jest.spyOn(repository, 'save');
      const service = new TasksService(repository);

      await expect(service.complete(id)).rejects.toThrow(TaskNotFoundError);
      await expect(service.reopen(id)).rejects.toThrow(TaskNotFoundError);
      expect(save).not.toHaveBeenCalled();
      await expect(repository.findAll()).resolves.toEqual([stored]);
    },
  );

  // ---- Story 4: borrar ----

  it('AC-4.8: delete() saca la Task del repository y deja las demás', async () => {
    const other = new Task(
      '2',
      'Comprar pan',
      new Date('2026-12-01T09:00:00.000Z'),
      null,
    );
    const repository = new InMemoryTaskRepository([pendingTask(), other]);

    await expect(
      new TasksService(repository).delete('1'),
    ).resolves.toBeUndefined();

    await expect(repository.findAll()).resolves.toEqual([other]);
  });

  it('AC-4.8: delete() borra también una Task completada', async () => {
    const repository = new InMemoryTaskRepository([completedTask()]);

    await new TasksService(repository).delete('1');

    await expect(repository.findAll()).resolves.toEqual([]);
  });

  it.each(['no-existe', 'abc'])(
    'AC-4.15: delete() con el id "%s" lanza TaskNotFoundError y no borra nada',
    async (id) => {
      const stored = pendingTask();
      const repository = new InMemoryTaskRepository([stored]);

      await expect(new TasksService(repository).delete(id)).rejects.toThrow(
        TaskNotFoundError,
      );
      await expect(repository.findAll()).resolves.toEqual([stored]);
    },
  );

  it('AC-4.15: delete() dos veces sobre la misma Task lanza TaskNotFoundError la segunda vez', async () => {
    const service = new TasksService(
      new InMemoryTaskRepository([pendingTask()]),
    );

    await service.delete('1');

    await expect(service.delete('1')).rejects.toThrow(TaskNotFoundError);
  });
});
