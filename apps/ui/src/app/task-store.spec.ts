import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { TaskDto } from 'task-contract';
import { TaskStore } from './task-store';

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
});
