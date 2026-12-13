import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { TaskDto } from 'task-contract';
import { App } from './app';

const EMPTY_PENDING = 'No hay tareas todavía';
const EMPTY_COMPLETED = 'Lo que completes aparece acá';
const LOAD_ERROR = 'No se pudo cargar la lista.';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let http: HttpTestingController;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    // Abre la página: el GET /api/tasks queda sin respuesta.
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  const columns = () => Array.from(page.querySelectorAll('app-column'));
  const column = (name: string) => {
    const found = columns().find(
      (c) => c.querySelector('.column-name')?.textContent?.trim() === name,
    );
    if (!found) throw new Error(`No existe la columna ${name}`);
    return found;
  };
  const counter = (name: string) =>
    column(name).querySelector('.column-count')?.textContent?.trim();
  const skeletons = (name: string) =>
    column(name).querySelectorAll('app-skeleton-card').length;
  const emptySlot = (name: string) =>
    column(name).querySelector('app-empty-slot')?.textContent?.trim();
  const retryButton = () =>
    Array.from(page.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Reintentar',
    );

  async function respond(tasks: TaskDto[]): Promise<void> {
    http.expectOne({ method: 'GET', url: '/api/tasks' }).flush(tasks);
    await fixture.whenStable();
  }

  async function failWithStatus(status: number): Promise<void> {
    http
      .expectOne({ method: 'GET', url: '/api/tasks' })
      .flush('boom', { status, statusText: 'Error' });
    await fixture.whenStable();
  }

  const task = (over: Partial<TaskDto>): TaskDto => ({
    id: '1',
    title: 'Comprar leche',
    completed: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    completedAt: null,
    ...over,
  });

  it('AC-1.1: sin ninguna Task muestra "No hay tareas todavía" en "Pendientes"', async () => {
    await respond([]);

    expect(emptySlot('Pendientes')).toBe(EMPTY_PENDING);
  });

  it('AC-1.2: sin completadas muestra "Lo que completes aparece acá" en "Completadas"', async () => {
    await respond([]);

    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);
  });

  it('AC-1.2: con solo pendientes "Completadas" sigue mostrando "Lo que completes aparece acá"', async () => {
    await respond([task({})]);

    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);
    expect(page.textContent).not.toContain(EMPTY_PENDING);
  });

  it('AC-1.1: con una Task completada no muestra "No hay tareas todavía"', async () => {
    await respond([
      task({ completed: true, completedAt: '2026-12-02T10:00:00.000Z' }),
    ]);

    expect(page.textContent).not.toContain(EMPTY_PENDING);
    expect(page.textContent).not.toContain(EMPTY_COMPLETED);
  });

  it('AC-1.3: mientras carga muestra 2 skeleton cards en "Pendientes" y 1 en "Completadas"', async () => {
    expect(skeletons('Pendientes')).toBe(2);
    expect(skeletons('Completadas')).toBe(1);

    await respond([]);
    expect(page.querySelectorAll('app-skeleton-card').length).toBe(0);
  });

  it('AC-1.4: mientras carga no muestra ningún empty slot', async () => {
    expect(page.querySelectorAll('app-empty-slot').length).toBe(0);
    expect(page.textContent).not.toContain(EMPTY_PENDING);
    expect(page.textContent).not.toContain(EMPTY_COMPLETED);

    await respond([]);
  });

  it('AC-1.5: si GET /api/tasks responde 500 muestra "No se pudo cargar la lista." con el botón "Reintentar" y no muestra el body del error', async () => {
    await failWithStatus(500);

    const panel = page.querySelector('app-load-error-panel');
    expect(panel?.textContent).toContain(LOAD_ERROR);
    expect(panel?.getAttribute('role')).toBe('alert');
    expect(page.textContent).not.toContain('boom');
    expect(retryButton()).toBeTruthy();
  });

  it('AC-1.5: si GET /api/tasks falla por error de red muestra el panel de falla de carga', async () => {
    http
      .expectOne({ method: 'GET', url: '/api/tasks' })
      .error(new ProgressEvent('error'));
    await fixture.whenStable();

    expect(page.textContent).toContain(LOAD_ERROR);
    expect(retryButton()).toBeTruthy();
  });

  it('AC-1.6: mientras el panel de falla de carga está visible oculta las dos columnas', async () => {
    await failWithStatus(500);

    expect(page.querySelector('app-load-error-panel')).toBeTruthy();
    expect(columns().length).toBe(0);
    expect(page.textContent).not.toContain('Pendientes');
    expect(page.textContent).not.toContain('Completadas');
  });

  it('AC-1.7: "Reintentar" vuelve a pedir GET /api/tasks desde el estado de carga y luego muestra el estado sin tareas', async () => {
    await failWithStatus(500);

    retryButton()?.click();
    await fixture.whenStable();

    expect(page.querySelector('app-load-error-panel')).toBeNull();
    expect(skeletons('Pendientes')).toBe(2);
    expect(skeletons('Completadas')).toBe(1);

    await respond([]);

    expect(emptySlot('Pendientes')).toBe(EMPTY_PENDING);
    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);
  });

  it('AC-1.7: si el reintento también falla vuelve al panel de falla de carga', async () => {
    await failWithStatus(500);

    retryButton()?.click();
    await fixture.whenStable();
    await failWithStatus(503);

    expect(page.textContent).toContain(LOAD_ERROR);
    expect(columns().length).toBe(0);
  });

  it('AC-1.8: muestra el título "Tareas" sobre "Pendientes" y después "Completadas", sin login', async () => {
    const title = page.querySelector('h1');
    expect(title?.textContent?.trim()).toBe('Tareas');

    const names = columns().map((c) =>
      c.querySelector('.column-name')?.textContent?.trim(),
    );
    expect(names).toEqual(['Pendientes', 'Completadas']);
    const board = page.querySelector('.board') as HTMLElement;
    const position = (title as HTMLElement).compareDocumentPosition(board);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(page.querySelector('input, form')).toBeNull();

    await respond([]);
  });

  it('AC-1.9: con la lista cargada y sin tareas cada columna muestra el contador 0', async () => {
    await respond([]);

    expect(counter('Pendientes')).toBe('0');
    expect(counter('Completadas')).toBe('0');
  });

  it('AC-1.9: cada columna cuenta sus propias Task', async () => {
    await respond([
      task({ id: '1' }),
      task({ id: '2' }),
      task({
        id: '3',
        completed: true,
        completedAt: '2026-12-02T10:00:00.000Z',
      }),
    ]);

    expect(counter('Pendientes')).toBe('2');
    expect(counter('Completadas')).toBe('1');
  });

  it('AC-1.11: mientras carga cada columna muestra el contador vacío', async () => {
    expect(counter('Pendientes')).toBe('');
    expect(counter('Completadas')).toBe('');

    await respond([]);
  });
});
