import { InvalidTitleError } from '../domain/invalid-title.error';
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
});
