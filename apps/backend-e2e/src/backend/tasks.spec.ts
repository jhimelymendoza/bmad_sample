import axios from 'axios';
import { clearTasks, insertTasks } from '../support/tasks-collection';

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
