import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { TaskDto } from 'task-contract';
import { CREATE_ERROR, TaskStore } from './task-store';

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
});
