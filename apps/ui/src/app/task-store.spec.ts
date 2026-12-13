import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { TaskDto } from 'task-contract';
import {
  COMPLETE_ERROR,
  CREATE_ERROR,
  DELETE_ERROR,
  REOPEN_ERROR,
  TaskStore,
} from './task-store';

describe('TaskStore', () => {
  let store: TaskStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(TaskStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  const request = () => http.expectOne({ method: 'GET', url: '/api/tasks' });

  const task = (over: Partial<TaskDto>): TaskDto => ({
    id: '1',
    title: 'Comprar leche',
    completed: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    completedAt: null,
    ...over,
  });

  it('AC-1.3: empieza en loading y no llama a HTTP hasta load()', () => {
    expect(store.status()).toBe('loading');
    http.expectNone('/api/tasks');
  });

  it('AC-1.3: load() queda en loading mientras GET /api/tasks no responde', () => {
    store.load();

    expect(store.status()).toBe('loading');
    request().flush([]);
  });

  it('AC-1.1: con 200 y [] pasa a ready con la lista y las dos columnas vacías', () => {
    store.load();
    request().flush([]);

    expect(store.status()).toBe('ready');
    expect(store.tasks()).toEqual([]);
    expect(store.pending()).toEqual([]);
    expect(store.completed()).toEqual([]);
  });

  it('AC-1.9: separa la lista en pendientes y completadas, cada una en su orden', () => {
    const oldPending = task({
      id: 'p1',
      createdAt: '2026-12-01T10:00:00.000Z',
    });
    const newPending = task({
      id: 'p2',
      createdAt: '2026-12-03T10:00:00.000Z',
    });
    const oldCompleted = task({
      id: 'c1',
      completed: true,
      completedAt: '2026-12-04T10:00:00.000Z',
    });
    const newCompleted = task({
      id: 'c2',
      completed: true,
      completedAt: '2026-12-05T10:00:00.000Z',
    });

    store.load();
    request().flush([oldPending, oldCompleted, newPending, newCompleted]);

    expect(store.pending().map((t) => t.id)).toEqual(['p2', 'p1']);
    expect(store.completed().map((t) => t.id)).toEqual(['c2', 'c1']);
  });

  it('AC-1.9: una completada sin completedAt queda al final de "Completadas"', () => {
    const dated = task({
      id: 'c1',
      completed: true,
      completedAt: '2026-12-04T10:00:00.000Z',
    });
    const undated = task({ id: 'c2', completed: true, completedAt: null });
    const alsoUndated = task({ id: 'c3', completed: true, completedAt: null });

    store.load();
    request().flush([undated, dated, alsoUndated]);

    expect(store.completed().map((t) => t.id)).toEqual(['c1', 'c2', 'c3']);
  });

  it('AC-1.5: con una respuesta 500 pasa a loadError', () => {
    store.load();
    request().flush({ message: 'boom' }, { status: 500, statusText: 'Error' });

    expect(store.status()).toBe('loadError');
    expect(store.tasks()).toEqual([]);
  });

  it('AC-1.5: con un error de red pasa a loadError', () => {
    store.load();
    request().error(new ProgressEvent('error'));

    expect(store.status()).toBe('loadError');
  });

  it('AC-1.7: retry() vuelve a loading, repite GET /api/tasks y con 200 pasa a ready', () => {
    store.load();
    request().flush(null, { status: 500, statusText: 'Error' });

    store.retry();

    expect(store.status()).toBe('loading');
    request().flush([]);
    expect(store.status()).toBe('ready');
  });

  it('AC-1.7: si el reintento falla vuelve a loadError', () => {
    store.load();
    request().flush(null, { status: 500, statusText: 'Error' });

    store.retry();
    request().error(new ProgressEvent('error'));

    expect(store.status()).toBe('loadError');
  });

  // ---- Story 2: crear ----

  const post = () => http.expectOne({ method: 'POST', url: '/api/tasks' });

  function ready(tasks: TaskDto[] = []): void {
    store.load();
    request().flush(tasks);
  }

  it('AC-2.6, AC-2.7: create() envía POST /api/tasks con el title con trim', async () => {
    ready();

    const result = store.create('  Comprar leche  ');

    const sent = post();
    expect(sent.request.body).toEqual({ title: 'Comprar leche' });
    expect(store.creating()).toBe(true);
    sent.flush(task({ id: 'n1' }), { status: 201, statusText: 'Created' });
    await expect(result).resolves.toBe(true);
    expect(store.creating()).toBe(false);
  });

  it('AC-2.9, AC-2.4: con 201 suma el TaskDto de la respuesta al inicio de pending, sin otro GET /api/tasks', async () => {
    ready([task({ id: 'old', createdAt: '2026-12-01T10:00:00.000Z' })]);

    const result = store.create('Comprar pan');
    expect(store.pending().map((t) => t.id)).toEqual(['old']); // sin actualización optimista
    post().flush(
      task({
        id: 'new',
        title: 'Comprar pan',
        createdAt: '2026-12-13T10:00:00.000Z',
      }),
      { status: 201, statusText: 'Created' },
    );
    await result;

    expect(store.pending().map((t) => t.id)).toEqual(['new', 'old']);
    http.expectNone({ method: 'GET', url: '/api/tasks' });
  });

  it.each([
    ['vacío', ''],
    ['de solo espacios', '   '],
  ])(
    'AC-2.11: create() con un title %s no llama a HTTP ni toca actionError',
    async (_case, title) => {
      ready();

      await expect(store.create(title)).resolves.toBe(false);

      http.expectNone({ method: 'POST', url: '/api/tasks' });
      expect(store.actionError()).toBeNull();
      expect(store.creating()).toBe(false);
      expect(store.tasks()).toEqual([]);
    },
  );

  it('AC-2.11: create() con un title vacío no borra el mensaje de una falla anterior', async () => {
    ready();
    const failed = store.create('Comprar leche');
    post().flush(null, { status: 500, statusText: 'Error' });
    await failed;

    await store.create('   ');

    expect(store.actionError()).toBe(CREATE_ERROR);
  });

  it('AC-2.15: dos create() con el mismo title dejan dos Task en la lista', async () => {
    ready();

    const first = store.create('Comprar leche');
    post().flush(task({ id: 'n1' }), { status: 201, statusText: 'Created' });
    await first;
    const second = store.create('Comprar leche');
    post().flush(task({ id: 'n2' }), { status: 201, statusText: 'Created' });
    await second;

    expect(store.pending().map((t) => t.title)).toEqual([
      'Comprar leche',
      'Comprar leche',
    ]);
  });

  it.each([400, 500])(
    'AC-2.18, AC-2.19: si POST /api/tasks responde %i setea el mensaje de error y deja la lista igual',
    async (status) => {
      const existing = [task({ id: 'old' })];
      ready(existing);

      const result = store.create('Comprar leche');
      post().flush({ message: 'boom' }, { status, statusText: 'Error' });

      await expect(result).resolves.toBe(false);
      expect(store.actionError()).toBe(
        'No se pudo agregar la tarea. Probá de nuevo.',
      );
      expect(store.tasks()).toEqual(existing);
      expect(store.creating()).toBe(false);
    },
  );

  it('AC-2.18, AC-2.19: si POST /api/tasks falla por error de red setea el mensaje de error y deja la lista igual', async () => {
    ready();

    const result = store.create('Comprar leche');
    post().error(new ProgressEvent('error'));

    await expect(result).resolves.toBe(false);
    expect(store.actionError()).toBe(CREATE_ERROR);
    expect(store.tasks()).toEqual([]);
  });

  it('AC-2.21: dismissError() borra el mensaje de error', async () => {
    ready();
    const result = store.create('Comprar leche');
    post().flush(null, { status: 500, statusText: 'Error' });
    await result;

    store.dismissError();

    expect(store.actionError()).toBeNull();
  });

  it('AC-2.22: una creación que termina bien borra el mensaje de error', async () => {
    ready();
    const failed = store.create('Comprar leche');
    post().flush(null, { status: 500, statusText: 'Error' });
    await failed;

    const retried = store.create('Comprar leche');
    post().flush(task({ id: 'n1' }), { status: 201, statusText: 'Created' });
    await retried;

    expect(store.actionError()).toBeNull();
  });

  it('AC-2.23: create() durante la carga inicial no llama a HTTP', async () => {
    store.load();

    await expect(store.create('Comprar leche')).resolves.toBe(false);

    http.expectNone({ method: 'POST', url: '/api/tasks' });
    expect(store.creating()).toBe(false);
    request().flush([]);
  });

  it('AC-2.24: create() con otra creación en curso no envía un segundo POST /api/tasks', async () => {
    ready();

    const first = store.create('Comprar leche');
    await expect(store.create('Comprar leche')).resolves.toBe(false);

    const sent = post(); // falla si hay más de un POST
    expect(store.creating()).toBe(true);
    sent.flush(task({ id: 'n1' }), { status: 201, statusText: 'Created' });
    await expect(first).resolves.toBe(true);
    expect(store.tasks()).toHaveLength(1);
  });

  // ---- Story 3: completar y reabrir ----

  const completeRequest = (id: string) =>
    http.expectOne({ method: 'POST', url: `/api/tasks/${id}/complete` });
  const reopenRequest = (id: string) =>
    http.expectOne({ method: 'POST', url: `/api/tasks/${id}/reopen` });
  const done = (over: Partial<TaskDto>): TaskDto =>
    task({
      completed: true,
      completedAt: '2026-12-10T10:00:00.000Z',
      ...over,
    });

  it('AC-3.1: complete() envía un solo POST /api/tasks/:id/complete sin body y reemplaza la Task con la respuesta, sin otro GET /api/tasks', async () => {
    ready([task({ id: 'a' }), task({ id: 'b' })]);

    const result = store.complete('a');
    const sent = completeRequest('a'); // falla si hay más de un request
    expect(sent.request.body).toBeNull();
    expect(store.pending().map((t) => t.id)).toEqual(['a', 'b']); // sin actualización optimista
    const response = done({ id: 'a' });
    sent.flush(response);
    await result;

    expect(store.pending().map((t) => t.id)).toEqual(['b']);
    expect(store.completed()).toEqual([response]);
    expect(store.tasks()).toHaveLength(2);
    http.expectNone({ method: 'GET', url: '/api/tasks' });
  });

  it('AC-3.3, AC-3.4: la Task recién completada queda primera en completed, por completedAt descendente', async () => {
    ready([
      task({ id: 'a' }),
      done({ id: 'c1', completedAt: '2026-12-04T10:00:00.000Z' }),
      done({ id: 'c2', completedAt: '2026-12-05T10:00:00.000Z' }),
    ]);

    const result = store.complete('a');
    completeRequest('a').flush(
      done({ id: 'a', completedAt: '2026-12-13T10:00:00.000Z' }),
    );
    await result;

    expect(store.completed().map((t) => t.id)).toEqual(['a', 'c2', 'c1']);
  });

  it('AC-3.6, AC-3.8: reopen() envía un solo POST /api/tasks/:id/reopen sin body y la Task vuelve a pending en su lugar por createdAt', async () => {
    ready([
      task({ id: 'new', createdAt: '2026-12-03T10:00:00.000Z' }),
      task({ id: 'old', createdAt: '2026-12-01T10:00:00.000Z' }),
      done({ id: 'mid', createdAt: '2026-12-02T10:00:00.000Z' }),
    ]);

    const result = store.reopen('mid');
    const sent = reopenRequest('mid');
    expect(sent.request.body).toBeNull();
    expect(store.completed().map((t) => t.id)).toEqual(['mid']); // sin actualización optimista
    sent.flush(task({ id: 'mid', createdAt: '2026-12-02T10:00:00.000Z' }));
    await result;

    expect(store.pending().map((t) => t.id)).toEqual(['new', 'mid', 'old']);
    expect(store.completed()).toEqual([]);
    http.expectNone({ method: 'GET', url: '/api/tasks' });
  });

  it('AC-3.11: complete() con un request sin responder para esa Task no envía otro request', async () => {
    ready([task({ id: 'a' })]);

    const first = store.complete('a');
    await store.complete('a');
    await store.reopen('a');

    const sent = completeRequest('a'); // falla si hay más de un request
    http.expectNone({ method: 'POST', url: '/api/tasks/a/reopen' });
    expect(store.pending().map((t) => t.id)).toEqual(['a']);
    sent.flush(done({ id: 'a' }));
    await first;
    expect(store.completed().map((t) => t.id)).toEqual(['a']);
  });

  it('AC-3.11: reopen() con un request sin responder para esa Task no envía otro request', async () => {
    ready([done({ id: 'a' })]);

    const first = store.reopen('a');
    await store.reopen('a');

    const sent = reopenRequest('a'); // falla si hay más de un request
    expect(store.completed().map((t) => t.id)).toEqual(['a']);
    sent.flush(task({ id: 'a' }));
    await first;
    expect(store.pending().map((t) => t.id)).toEqual(['a']);
  });

  it('AC-3.11: dos Task distintas pueden estar en curso a la vez, y una Task acepta otra acción cuando la anterior respondió', async () => {
    ready([task({ id: 'a' }), task({ id: 'b' })]);

    const first = store.complete('a');
    const second = store.complete('b');
    completeRequest('a').flush(done({ id: 'a' }));
    completeRequest('b').flush(done({ id: 'b' }));
    await Promise.all([first, second]);
    expect(store.completed()).toHaveLength(2);

    const third = store.reopen('a');
    reopenRequest('a').flush(task({ id: 'a' }));
    await third;
    expect(store.pending().map((t) => t.id)).toEqual(['a']);
  });

  it.each([404, 500])(
    'AC-3.12, AC-3.14: si completar responde %i setea "No se pudo completar la tarea. Probá de nuevo." y deja la lista igual',
    async (status) => {
      const existing = [task({ id: 'a' }), done({ id: 'c' })];
      ready(existing);

      const result = store.complete('a');
      completeRequest('a').flush(
        { message: 'boom' },
        { status, statusText: 'Error' },
      );
      await result;

      expect(store.actionError()).toBe(
        'No se pudo completar la tarea. Probá de nuevo.',
      );
      expect(store.tasks()).toEqual(existing);
    },
  );

  it('AC-3.12, AC-3.14: si completar falla por error de red setea el mensaje de completar, deja la lista igual y permite reintentar', async () => {
    const existing = [task({ id: 'a' })];
    ready(existing);

    const result = store.complete('a');
    completeRequest('a').error(new ProgressEvent('error'));
    await result;

    expect(store.actionError()).toBe(COMPLETE_ERROR);
    expect(store.tasks()).toEqual(existing);

    const retried = store.complete('a');
    completeRequest('a').flush(done({ id: 'a' }));
    await retried;
    expect(store.actionError()).toBeNull();
    expect(store.completed().map((t) => t.id)).toEqual(['a']);
  });

  it.each([404, 500])(
    'AC-3.13, AC-3.14: si reabrir responde %i setea "No se pudo reabrir la tarea. Probá de nuevo." y deja la lista igual',
    async (status) => {
      const existing = [task({ id: 'a' }), done({ id: 'c' })];
      ready(existing);

      const result = store.reopen('c');
      reopenRequest('c').flush(
        { message: 'boom' },
        { status, statusText: 'Error' },
      );
      await result;

      expect(store.actionError()).toBe(
        'No se pudo reabrir la tarea. Probá de nuevo.',
      );
      expect(store.tasks()).toEqual(existing);
    },
  );

  it('AC-3.13, AC-3.14: si reabrir falla por error de red setea el mensaje de reabrir y deja la lista igual', async () => {
    const existing = [done({ id: 'c' })];
    ready(existing);

    const result = store.reopen('c');
    reopenRequest('c').error(new ProgressEvent('error'));
    await result;

    expect(store.actionError()).toBe(REOPEN_ERROR);
    expect(store.tasks()).toEqual(existing);
  });

  it('AC-3.12: tras una falla de crear y luego una de completar, actionError es solo el mensaje de completar', async () => {
    ready([task({ id: 'a' })]);
    const created = store.create('Comprar pan');
    post().flush(null, { status: 500, statusText: 'Error' });
    await created;
    expect(store.actionError()).toBe(CREATE_ERROR);

    const completed = store.complete('a');
    completeRequest('a').flush(null, { status: 500, statusText: 'Error' });
    await completed;

    expect(store.actionError()).toBe(COMPLETE_ERROR);
  });

  // ---- Story 4: borrar ----

  const deleteRequest = (id: string) =>
    http.expectOne({ method: 'DELETE', url: `/api/tasks/${id}` });
  const noContent = { status: 204, statusText: 'No Content' };

  it('AC-4.7, AC-4.9: delete() envía un solo DELETE /api/tasks/:id sin body y saca la Task solo con la respuesta, sin otro GET /api/tasks', async () => {
    ready([task({ id: 'a' }), task({ id: 'b' }), done({ id: 'c' })]);

    const result = store.delete('a');
    const sent = deleteRequest('a'); // falla si hay más de un request
    expect(sent.request.body).toBeNull();
    expect(store.isDeleting('a')).toBe(true);
    expect(store.isDeleting('b')).toBe(false);
    expect(store.tasks()).toHaveLength(3); // sin actualización optimista
    sent.flush(null, noContent);

    await expect(result).resolves.toBe(true);
    expect(store.pending().map((t) => t.id)).toEqual(['b']);
    expect(store.completed().map((t) => t.id)).toEqual(['c']);
    expect(store.isDeleting('a')).toBe(false);
    http.expectNone({ method: 'GET', url: '/api/tasks' });
  });

  it('AC-4.9: delete() saca una Task completada de completed', async () => {
    ready([task({ id: 'a' }), done({ id: 'c' })]);

    const result = store.delete('c');
    deleteRequest('c').flush(null, noContent);
    await result;

    expect(store.completed()).toEqual([]);
    expect(store.pending().map((t) => t.id)).toEqual(['a']);
  });

  it('AC-4.9: un borrado que termina bien borra el mensaje de error', async () => {
    ready([task({ id: 'a' })]);
    const failed = store.delete('a');
    deleteRequest('a').flush(null, { status: 500, statusText: 'Error' });
    await failed;
    expect(store.actionError()).toBe(DELETE_ERROR);

    const retried = store.delete('a');
    deleteRequest('a').flush(null, noContent);

    await expect(retried).resolves.toBe(true);
    expect(store.actionError()).toBeNull();
    expect(store.tasks()).toEqual([]);
  });

  it('AC-4.12: delete() con un DELETE sin responder para esa Task no envía otro request', async () => {
    ready([task({ id: 'a' })]);

    const first = store.delete('a');
    await expect(store.delete('a')).resolves.toBe(false);

    const sent = deleteRequest('a'); // falla si hay más de un request
    expect(store.isDeleting('a')).toBe(true);
    expect(store.tasks()).toHaveLength(1);
    expect(store.actionError()).toBeNull();
    sent.flush(null, noContent);
    await expect(first).resolves.toBe(true);
    expect(store.tasks()).toEqual([]);
  });

  it('AC-4.12: un completar sin responder no frena el delete() de esa Task, y su respuesta tardía no la vuelve a agregar', async () => {
    ready([task({ id: 'a' }), task({ id: 'b' })]);

    const completing = store.complete('a');
    const deleting = store.delete('a');
    deleteRequest('a').flush(null, noContent);
    await expect(deleting).resolves.toBe(true);
    completeRequest('a').flush(done({ id: 'a' }));
    await completing;

    expect(store.tasks().map((t) => t.id)).toEqual(['b']);
  });

  it('AC-4.12: dos Task distintas pueden tener un borrado en curso a la vez', async () => {
    ready([task({ id: 'a' }), task({ id: 'b' })]);

    const first = store.delete('a');
    const second = store.delete('b');
    deleteRequest('b').flush(null, noContent);
    deleteRequest('a').flush(null, noContent);

    await expect(Promise.all([first, second])).resolves.toEqual([true, true]);
    expect(store.tasks()).toEqual([]);
  });

  it.each([404, 500])(
    'AC-4.13, AC-4.14: si DELETE responde %i setea "No se pudo borrar la tarea. Probá de nuevo." y deja la lista igual',
    async (status) => {
      const existing = [task({ id: 'a' }), done({ id: 'c' })];
      ready(existing);

      const result = store.delete('a');
      deleteRequest('a').flush(
        { message: 'boom' },
        { status, statusText: 'Error' },
      );

      await expect(result).resolves.toBe(false);
      expect(store.actionError()).toBe(
        'No se pudo borrar la tarea. Probá de nuevo.',
      );
      expect(store.tasks()).toEqual(existing);
      expect(store.isDeleting('a')).toBe(false);
    },
  );

  it('AC-4.13, AC-4.14: si DELETE falla por error de red setea el mensaje de borrar y deja la lista igual', async () => {
    const existing = [done({ id: 'c' })];
    ready(existing);

    const result = store.delete('c');
    deleteRequest('c').error(new ProgressEvent('error'));

    await expect(result).resolves.toBe(false);
    expect(store.actionError()).toBe(DELETE_ERROR);
    expect(store.tasks()).toEqual(existing);
  });
});
