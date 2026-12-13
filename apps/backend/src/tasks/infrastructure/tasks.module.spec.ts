import { INestApplication } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Task } from '../domain/task';
import { TASK_REPOSITORY } from '../domain/task.repository';
import { InMemoryTaskRepository } from '../testing/in-memory-task.repository';
import { TaskRecord } from './task.schema';
import { TasksModule } from './tasks.module';

describe('TasksModule', () => {
  let app: INestApplication;
  let repository: InMemoryTaskRepository;

  beforeEach(async () => {
    repository = new InMemoryTaskRepository();
    const moduleRef = await Test.createTestingModule({ imports: [TasksModule] })
      .useMocker((token) => (token === getConnectionToken() ? {} : undefined))
      .overrideProvider(getModelToken(TaskRecord.name))
      .useValue({})
      .overrideProvider(TASK_REPOSITORY)
      .useValue(repository)
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0);
  });

  afterEach(async () => {
    await app.close();
  });

  it('AC-1.10: GET /api/tasks sin credenciales responde 200 con [] (sin MongoDB)', async () => {
    const response = await fetch(`${await app.getUrl()}/api/tasks`);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([]);
  });

  async function post(body?: string): Promise<Response> {
    return fetch(`${await app.getUrl()}/api/tasks`, {
      method: 'POST',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body,
    });
  }

  it('AC-2.8: POST /api/tasks responde 201 con el TaskDto de la Task guardada', async () => {
    const response = await post(JSON.stringify({ title: '  Comprar leche  ' }));

    expect(response.status).toBe(201);
    const dto = await response.json();
    expect(dto).toEqual({
      id: expect.any(String),
      title: 'Comprar leche',
      completed: false,
      createdAt: expect.any(String),
      completedAt: null,
    });
    expect(new Date(dto.createdAt).toISOString()).toBe(dto.createdAt);
    const stored = await repository.findAll();
    expect(stored.map((task) => task.id)).toEqual([dto.id]);
  });

  it('AC-2.8: POST /api/tasks acepta un title de 200 caracteres con espacios alrededor', async () => {
    const title = 'a'.repeat(200);

    const response = await post(JSON.stringify({ title: `  ${title}  ` }));

    expect(response.status).toBe(201);
    expect((await response.json()).title).toBe(title);
  });

  it('AC-2.15: POST /api/tasks dos veces con el mismo title guarda dos Task', async () => {
    const first = await post(JSON.stringify({ title: 'Comprar leche' }));
    const second = await post(JSON.stringify({ title: 'Comprar leche' }));

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect((await first.json()).id).not.toBe((await second.json()).id);
    await expect(repository.findAll()).resolves.toHaveLength(2);
  });

  it.each([
    ['vacío', ''],
    ['de solo espacios', '   '],
    ['de 201 caracteres', 'a'.repeat(201)],
  ])(
    'AC-2.16, AC-2.17: POST /api/tasks con un title %s responde 400 y el repository queda igual',
    async (_case, title) => {
      const response = await post(JSON.stringify({ title }));

      expect(response.status).toBe(400);
      await expect(repository.findAll()).resolves.toEqual([]);
    },
  );

  it.each([
    ['{}', '{}'],
    ['ausente', undefined],
    ['con un title que no es texto', JSON.stringify({ title: 5 })],
  ])(
    'AC-2.28, AC-2.17: POST /api/tasks con body %s responde 400 y el repository queda igual',
    async (_case, body) => {
      const response = await post(body);

      expect(response.status).toBe(400);
      await expect(repository.findAll()).resolves.toEqual([]);
    },
  );

  // ---- Story 3: completar y reabrir ----

  async function act(id: string, action: 'complete' | 'reopen') {
    return fetch(`${await app.getUrl()}/api/tasks/${id}/${action}`, {
      method: 'POST',
    });
  }

  async function seed(completedAt: Date | null): Promise<void> {
    const created = await repository.add('Comprar leche');
    await repository.save(
      new Task(created.id, created.title, created.createdAt, completedAt),
    );
  }

  it('AC-3.2: POST /api/tasks/:id/complete responde 200 con completed true y guarda completedAt', async () => {
    const { id } = await repository.add('Comprar leche');

    const response = await act(id, 'complete');

    expect(response.status).toBe(200);
    const dto = await response.json();
    expect(dto).toEqual({
      id,
      title: 'Comprar leche',
      completed: true,
      createdAt: expect.any(String),
      completedAt: expect.any(String),
    });
    expect(new Date(dto.completedAt).toISOString()).toBe(dto.completedAt);
    const stored = await repository.findById(id);
    expect(stored?.completedAt?.toISOString()).toBe(dto.completedAt);
  });

  it('AC-3.7: POST /api/tasks/:id/reopen responde 200 con completed false y completedAt null', async () => {
    await seed(new Date('2026-12-02T10:00:00.000Z'));
    const [{ id }] = await repository.findAll();

    const response = await act(id, 'reopen');

    expect(response.status).toBe(200);
    const dto = await response.json();
    expect(dto.completed).toBe(false);
    expect(dto.completedAt).toBeNull();
    expect((await repository.findById(id))?.completedAt).toBeNull();
  });

  it('AC-3.15: POST /api/tasks/:id/complete sobre una completada responde 200 y conserva el completedAt original', async () => {
    await seed(new Date('2026-12-02T10:00:00.000Z'));
    const [{ id }] = await repository.findAll();

    const response = await act(id, 'complete');

    expect(response.status).toBe(200);
    expect((await response.json()).completedAt).toBe(
      '2026-12-02T10:00:00.000Z',
    );
  });

  it('AC-3.16: POST /api/tasks/:id/reopen sobre una pendiente responde 200 sin cambios', async () => {
    const created = await repository.add('Comprar leche');

    const response = await act(created.id, 'reopen');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: created.id,
      title: 'Comprar leche',
      completed: false,
      createdAt: created.createdAt.toISOString(),
      completedAt: null,
    });
  });

  it.each([
    ['no-existe', 'complete'],
    ['no-existe', 'reopen'],
    ['abc', 'complete'],
    ['abc', 'reopen'],
  ] as const)(
    'AC-3.17: POST /api/tasks/%s/%s responde 404 y el repository queda igual',
    async (id, action) => {
      const created = await repository.add('Comprar leche');

      const response = await act(id, action);

      expect(response.status).toBe(404);
      await expect(repository.findAll()).resolves.toEqual([created]);
    },
  );

  // ---- Story 4: borrar ----

  async function remove(id: string): Promise<Response> {
    return fetch(`${await app.getUrl()}/api/tasks/${id}`, { method: 'DELETE' });
  }

  it('AC-4.8, AC-4.10: DELETE /api/tasks/:id responde 204 sin body y la Task no vuelve en GET /api/tasks', async () => {
    const kept = await repository.add('Comprar pan');
    const { id } = await repository.add('Comprar leche');

    const response = await remove(id);

    expect(response.status).toBe(204);
    await expect(response.text()).resolves.toBe('');
    const list = await fetch(`${await app.getUrl()}/api/tasks`);
    const ids = (await list.json()).map((dto: { id: string }) => dto.id);
    expect(ids).toEqual([kept.id]);
    await expect(repository.findAll()).resolves.toEqual([kept]);
  });

  it.each(['no-existe', 'abc'])(
    'AC-4.15: DELETE /api/tasks/%s responde 404 y el repository queda igual',
    async (id) => {
      const created = await repository.add('Comprar leche');

      const response = await remove(id);

      expect(response.status).toBe(404);
      await expect(repository.findAll()).resolves.toEqual([created]);
    },
  );
});
