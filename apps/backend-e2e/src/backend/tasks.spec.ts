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

describe('POST /api/tasks/:id/complete y POST /api/tasks/:id/reopen', () => {
  // AD-8: cada test arranca con la collection `tasks` de `todo_app_test` vacía.
  beforeEach(() => {
    clearTasks();
  });

  afterAll(() => {
    clearTasks();
  });

  // axios rechaza un 404 salvo con `validateStatus`. Los dos endpoints van sin body.
  const act = (id: string, action: 'complete' | 'reopen') =>
    axios.post(`/api/tasks/${id}/${action}`, undefined, {
      validateStatus: () => true,
    });

  const pendingSeed = {
    title: 'Comprar leche',
    createdAt: '2026-12-01T10:00:00.000Z',
    completedAt: null,
  };
  const completedSeed = {
    title: 'Crear el monorepo Nx',
    createdAt: '2026-12-01T09:00:00.000Z',
    completedAt: '2026-12-02T10:00:00.000Z',
  };

  it('AC-3.2: completar una pendiente responde 200 con completed true y completedAt ISO 8601, y el document guarda completedAt', async () => {
    const [id] = insertTasks([pendingSeed]);
    const before = Date.now();

    const res = await act(id, 'complete');

    expect(res.status).toBe(200);
    expect(res.data).toEqual({
      id,
      title: 'Comprar leche',
      completed: true,
      createdAt: '2026-12-01T10:00:00.000Z',
      completedAt: expect.any(String),
    });
    expect(new Date(res.data.completedAt).toISOString()).toBe(
      res.data.completedAt,
    );
    expect(new Date(res.data.completedAt).getTime()).toBeGreaterThanOrEqual(
      before - 1000,
    );
    const stored = await axios.get('/api/tasks');
    expect(stored.data).toEqual([res.data]);
    expect(countTasks()).toBe(1);
  });

  it('AC-3.7: reabrir una completada responde 200 con completed false y completedAt null, y el document queda pendiente', async () => {
    const [id] = insertTasks([completedSeed]);

    const res = await act(id, 'reopen');

    expect(res.status).toBe(200);
    expect(res.data).toEqual({
      id,
      title: 'Crear el monorepo Nx',
      completed: false,
      createdAt: '2026-12-01T09:00:00.000Z',
      completedAt: null,
    });
    const stored = await axios.get('/api/tasks');
    expect(stored.data).toEqual([res.data]);
  });

  it('AC-3.9: tras completar una Task, cada GET /api/tasks la devuelve con completed true y el mismo completedAt', async () => {
    const [completedId, otherId] = insertTasks([pendingSeed, completedSeed]);

    const completed = (await act(completedId, 'complete')).data;
    const beforeReload = await axios.get('/api/tasks');
    const afterReload = await axios.get('/api/tasks');

    expect(beforeReload.data).toHaveLength(2);
    expect(beforeReload.data).toEqual(
      expect.arrayContaining([
        completed,
        {
          id: otherId,
          title: 'Crear el monorepo Nx',
          completed: true,
          createdAt: '2026-12-01T09:00:00.000Z',
          completedAt: '2026-12-02T10:00:00.000Z',
        },
      ]),
    );
    expect(afterReload.data).toEqual(beforeReload.data);
  });

  it('AC-3.15: completar una completada responde 200 y conserva el completedAt original', async () => {
    const [id] = insertTasks([completedSeed]);

    const res = await act(id, 'complete');

    expect(res.status).toBe(200);
    expect(res.data.completed).toBe(true);
    expect(res.data.completedAt).toBe('2026-12-02T10:00:00.000Z');
    const stored = await axios.get('/api/tasks');
    expect(stored.data[0].completedAt).toBe('2026-12-02T10:00:00.000Z');
  });

  it('AC-3.15: completar dos veces seguidas devuelve el completedAt de la primera vez', async () => {
    const [id] = insertTasks([pendingSeed]);

    const first = await act(id, 'complete');
    const second = await act(id, 'complete');

    expect(second.status).toBe(200);
    expect(second.data).toEqual(first.data);
  });

  it('AC-3.16: reabrir una pendiente responde 200 y la devuelve sin cambios', async () => {
    const [id] = insertTasks([pendingSeed]);

    const res = await act(id, 'reopen');

    expect(res.status).toBe(200);
    expect(res.data).toEqual({
      id,
      title: 'Comprar leche',
      completed: false,
      createdAt: '2026-12-01T10:00:00.000Z',
      completedAt: null,
    });
  });

  it.each([
    ['que no existe', '000000000000000000000000', 'complete'],
    ['que no existe', '000000000000000000000000', 'reopen'],
    ['con formato inválido', 'abc', 'complete'],
    ['con formato inválido', 'abc', 'reopen'],
  ] as const)(
    'AC-3.17: con un id %s (%s), %s responde 404 y las Task guardadas quedan igual',
    async (_case, id, action) => {
      insertTasks([pendingSeed, completedSeed]);
      const before = await axios.get('/api/tasks');

      const res = await act(id, action);

      expect(res.status).toBe(404);
      const after = await axios.get('/api/tasks');
      expect(after.data).toEqual(before.data);
    },
  );
});

describe('DELETE /api/tasks/:id', () => {
  // AD-8: cada test arranca con la collection `tasks` de `todo_app_test` vacía.
  beforeEach(() => {
    clearTasks();
  });

  afterAll(() => {
    clearTasks();
  });

  // axios rechaza un 404 salvo con `validateStatus`.
  const remove = (id: string) =>
    axios.delete(`/api/tasks/${id}`, { validateStatus: () => true });

  const pendingSeed = {
    title: 'Comprar leche',
    createdAt: '2026-12-01T10:00:00.000Z',
    completedAt: null,
  };
  const completedSeed = {
    title: 'Crear el monorepo Nx',
    createdAt: '2026-12-01T09:00:00.000Z',
    completedAt: '2026-12-02T10:00:00.000Z',
  };

  it('AC-4.8: borrar una Task guardada responde 204 sin body', async () => {
    const [id] = insertTasks([pendingSeed]);

    const res = await remove(id);

    expect(res.status).toBe(204);
    expect(res.data).toBe('');
  });

  it('AC-4.8, AC-4.10: la Task borrada no vuelve en GET /api/tasks ni queda en la collection, y las demás siguen', async () => {
    const [pendingId, completedId] = insertTasks([pendingSeed, completedSeed]);

    const res = await remove(pendingId);

    expect(res.status).toBe(204);
    const list = await axios.get('/api/tasks');
    expect(list.data.map((task: { id: string }) => task.id)).toEqual([
      completedId,
    ]);
    expect(countTasks()).toBe(1);
  });

  it('AC-4.8, AC-4.10: borra también una Task completada y la collection queda vacía', async () => {
    const [id] = insertTasks([completedSeed]);

    const res = await remove(id);

    expect(res.status).toBe(204);
    expect((await axios.get('/api/tasks')).data).toEqual([]);
    expect(countTasks()).toBe(0);
  });

  it.each([
    ['que no existe', '000000000000000000000000'],
    ['con formato inválido', 'abc'],
  ])(
    'AC-4.15: con un id %s (%s) responde 404 y las Task guardadas quedan igual',
    async (_case, id) => {
      insertTasks([pendingSeed, completedSeed]);
      const before = await axios.get('/api/tasks');

      const res = await remove(id);

      expect(res.status).toBe(404);
      const after = await axios.get('/api/tasks');
      expect(after.data).toEqual(before.data);
      expect(countTasks()).toBe(2);
    },
  );

  it('AC-4.15: borrar dos veces la misma Task responde 404 la segunda vez', async () => {
    const [id] = insertTasks([pendingSeed]);

    const first = await remove(id);
    const second = await remove(id);

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });
});
