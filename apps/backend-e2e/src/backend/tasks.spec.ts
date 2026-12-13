import axios from 'axios';
import {
  clearTasks,
  countTasks,
  insertTasks,
} from '../support/tasks-collection';

describe('GET /api/tasks', () => {
  // AD-8: cada test arranca con la collection `tasks` de `todo_app_test` vacía.
  beforeEach(() => {
    clearTasks();
  });

  afterAll(() => {
    clearTasks();
  });

  it('AC-1.10: sin credenciales y con la collection tasks vacía responde 200 con []', async () => {
    const res = await axios.get('/api/tasks');

    expect(res.config.headers.Authorization).toBeUndefined();
    expect(res.config.headers.Cookie).toBeUndefined();
    expect(res.status).toBe(200);
    expect(res.data).toEqual([]);
  });

  it('AC-1.10: lee de todo_app_test y arma un TaskDto por cada document', async () => {
    const [pendingId, completedId] = insertTasks([
      {
        title: 'Comprar leche',
        createdAt: '2026-12-01T10:00:00.000Z',
        completedAt: null,
      },
      {
        title: 'Crear el monorepo Nx',
        createdAt: '2026-12-01T09:00:00.000Z',
        completedAt: '2026-12-02T10:00:00.000Z',
      },
    ]);

    const res = await axios.get('/api/tasks');

    expect(res.status).toBe(200);
    expect(res.data).toHaveLength(2);
    expect(res.data).toEqual(
      expect.arrayContaining([
        {
          id: pendingId,
          title: 'Comprar leche',
          completed: false,
          createdAt: '2026-12-01T10:00:00.000Z',
          completedAt: null,
        },
        {
          id: completedId,
          title: 'Crear el monorepo Nx',
          completed: true,
          createdAt: '2026-12-01T09:00:00.000Z',
          completedAt: '2026-12-02T10:00:00.000Z',
        },
      ]),
    );
  });
});

describe('POST /api/tasks', () => {
  // AD-8: cada test arranca con la collection `tasks` de `todo_app_test` vacía.
  beforeEach(() => {
    clearTasks();
  });

  afterAll(() => {
    clearTasks();
  });

  // axios rechaza un 400 salvo con `validateStatus`.
  const post = (body?: unknown) =>
    axios.post('/api/tasks', body, { validateStatus: () => true });

  it('AC-2.8: con un title con espacios alrededor responde 201 con el TaskDto de la Task guardada', async () => {
    const res = await post({ title: '  Comprar leche  ' });

    expect(res.status).toBe(201);
    expect(res.data).toEqual({
      id: expect.any(String),
      title: 'Comprar leche',
      completed: false,
      createdAt: expect.any(String),
      completedAt: null,
    });
    expect(new Date(res.data.createdAt).toISOString()).toBe(res.data.createdAt);
    expect(countTasks()).toBe(1);
  });

  it('AC-2.8: acepta un title de 200 caracteres, también con espacios alrededor', async () => {
    const title = 'a'.repeat(200);

    const exact = await post({ title });
    const padded = await post({ title: `   ${title}   ` });

    expect(exact.status).toBe(201);
    expect(exact.data.title).toBe(title);
    expect(padded.status).toBe(201);
    expect(padded.data.title).toBe(title);
  });

  it('AC-2.8: acepta un title de solo dígitos en texto', async () => {
    const res = await post({ title: '5' });

    expect(res.status).toBe(201);
    expect(res.data.title).toBe('5');
  });

  it('AC-2.15: dos creaciones con el mismo title guardan dos Task', async () => {
    const first = await post({ title: 'Comprar leche' });
    const second = await post({ title: 'Comprar leche' });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.data.id).not.toBe(first.data.id);
    expect(countTasks()).toBe(2);
    const list = await axios.get('/api/tasks');
    expect(list.data.map((task: { title: string }) => task.title)).toEqual([
      'Comprar leche',
      'Comprar leche',
    ]);
  });

  it.each([
    ['vacío', ''],
    ['de solo espacios', '   '],
    ['de 201 caracteres', 'a'.repeat(201)],
  ])(
    'AC-2.16, AC-2.17: con un title %s responde 400 y la collection tasks no gana documentos',
    async (_case, title) => {
      const res = await post({ title });

      expect(res.status).toBe(400);
      expect(countTasks()).toBe(0);
    },
  );

  it.each([
    ['{}', {}],
    ['ausente', undefined],
    ['con un title que no es texto', { title: 5 }],
  ])(
    'AC-2.28, AC-2.17: con body %s responde 400 y la collection tasks no gana documentos',
    async (_case, body) => {
      const res = await post(body);

      expect(res.status).toBe(400);
      expect(countTasks()).toBe(0);
    },
  );

  it('AC-2.3: tras crear dos Task, cada GET /api/tasks devuelve las mismas dos con los mismos id, title y createdAt', async () => {
    const first = (await post({ title: 'Comprar leche' })).data;
    const second = (await post({ title: 'Comprar pan' })).data;

    const beforeReload = await axios.get('/api/tasks');
    const afterReload = await axios.get('/api/tasks');

    expect(beforeReload.data).toHaveLength(2);
    expect(beforeReload.data).toEqual(expect.arrayContaining([first, second]));
    expect(afterReload.data).toEqual(beforeReload.data);
  });
});
