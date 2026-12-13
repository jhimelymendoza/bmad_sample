import { INestApplication } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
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
});
