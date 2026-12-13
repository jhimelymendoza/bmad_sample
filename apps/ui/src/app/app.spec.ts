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
const CREATE_ERROR = 'No se pudo agregar la tarea. Probá de nuevo.';
const COMPLETE_ERROR = 'No se pudo completar la tarea. Probá de nuevo.';
const REOPEN_ERROR = 'No se pudo reabrir la tarea. Probá de nuevo.';
const DELETE_ERROR = 'No se pudo borrar la tarea. Probá de nuevo.';
const NOTHING_PENDING = 'Nada pendiente';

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

    expect(page.querySelector('form, input[type="password"]')).toBeNull();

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

  // ---- Story 2: capturar tareas y verlas en el tablero ----

  const titleInput = () => {
    const found = column('Pendientes').querySelector('input');
    if (!found) throw new Error('No existe el title field');
    return found;
  };
  const charCounter = () => {
    const found = page.querySelector('app-title-field .counter');
    if (!found) throw new Error('No existe el character counter');
    return found;
  };
  const cardTitles = (name: string, root: HTMLElement = page) => {
    const found = Array.from(root.querySelectorAll('app-column')).find(
      (c) => c.querySelector('.column-name')?.textContent?.trim() === name,
    );
    return Array.from(found?.querySelectorAll('app-task-card') ?? []).map(
      (card) => card.textContent?.trim(),
    );
  };
  const banner = () => page.querySelector('app-error-banner');
  const closeButton = () =>
    page.querySelector<HTMLButtonElement>('button[aria-label="Cerrar"]');

  /** Deja correr las promesas del TaskStore y espera el render. */
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  async function type(text: string): Promise<void> {
    const input = titleInput();
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function pressEnter(): Promise<void> {
    titleInput().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await settle();
  }

  const postRequest = () =>
    http.expectOne({ method: 'POST', url: '/api/tasks' });

  async function confirmCreation(created: TaskDto): Promise<void> {
    postRequest().flush(created, { status: 201, statusText: 'Created' });
    await settle();
  }

  async function failCreation(status: number): Promise<void> {
    postRequest().flush(
      { message: 'boom del backend' },
      { status, statusText: 'Error' },
    );
    await settle();
  }

  const three = [
    task({ id: 'b', title: 'Segunda', createdAt: '2026-12-02T10:00:00.000Z' }),
    task({ id: 'c', title: 'Tercera', createdAt: '2026-12-03T10:00:00.000Z' }),
    task({ id: 'a', title: 'Primera', createdAt: '2026-12-01T10:00:00.000Z' }),
  ];

  it('AC-2.1: al abrir la página muestra una task card por cada Task guardada, con su title, y el contador en 3', async () => {
    await respond(three);

    expect(cardTitles('Pendientes')).toHaveLength(3);
    expect(cardTitles('Pendientes')).toEqual(
      expect.arrayContaining(['Primera', 'Segunda', 'Tercera']),
    );
    expect(counter('Pendientes')).toBe('3');
    expect(cardTitles('Completadas')).toEqual([]);
  });

  it('AC-2.1: la task card muestra solo el title', async () => {
    await respond([task({ title: 'Comprar leche' })]);

    const card = column('Pendientes').querySelector('app-task-card');
    expect(card?.textContent?.trim()).toBe('Comprar leche');
  });

  it('AC-2.2: "Pendientes" ordena las task cards por createdAt, de la más nueva a la más vieja', async () => {
    await respond(three);

    expect(cardTitles('Pendientes')).toEqual(['Tercera', 'Segunda', 'Primera']);
  });

  it('AC-2.3: tras recargar la página muestra las mismas Task en el mismo orden', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    const first = task({
      id: 'n1',
      title: 'Comprar leche',
      createdAt: '2026-12-05T10:00:00.000Z',
    });
    await confirmCreation(first);
    await type('Comprar pan');
    await pressEnter();
    const second = task({
      id: 'n2',
      title: 'Comprar pan',
      createdAt: '2026-12-05T11:00:00.000Z',
    });
    await confirmCreation(second);
    const beforeReload = cardTitles('Pendientes');

    // Recarga: una página nueva, con un TaskStore nuevo, que solo conoce lo
    // que devuelve el nuevo GET /api/tasks.
    fixture.destroy();
    http.verify();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    await fixture.whenStable();
    expect(cardTitles('Pendientes')).toEqual([]);
    await respond([first, second]);

    expect(beforeReload).toEqual(['Comprar pan', 'Comprar leche']);
    expect(cardTitles('Pendientes')).toEqual(beforeReload);
  });

  it('AC-2.4: una creación que termina bien no vuelve a pedir GET /api/tasks', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await confirmCreation(task({ id: 'n1' }));

    http.expectNone({ method: 'GET', url: '/api/tasks' });
    expect(cardTitles('Pendientes')).toEqual(['Comprar leche']);
  });

  it('AC-2.5: al abrir la página el foco está en el title field, ya durante la carga', async () => {
    expect(document.activeElement).toBe(titleInput());

    await respond([]);
    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-2.5: tras "Reintentar" el title field vuelve a aparecer con el foco', async () => {
    await failWithStatus(500);
    expect(page.querySelector('app-title-field')).toBeNull();

    retryButton()?.click();
    await fixture.whenStable();

    expect(document.activeElement).toBe(titleInput());
    await respond([]);
  });

  it('AC-2.6: Enter envía el title sin espacios al inicio ni al final', async () => {
    await respond([]);
    await type('  Comprar leche  ');
    await pressEnter();

    const request = postRequest();
    expect(request.request.body).toEqual({ title: 'Comprar leche' });
    request.flush(task({ id: 'n1' }), { status: 201, statusText: 'Created' });
    await settle();
  });

  it('AC-2.7: Enter con un title de 1 a 200 caracteres envía un solo POST /api/tasks', async () => {
    await respond([]);

    for (const title of ['5', 'a'.repeat(200)]) {
      await type(title);
      await pressEnter();

      const request = postRequest();
      expect(request.request.body).toEqual({ title });
      request.flush(task({ id: `id-${title.length}`, title }), {
        status: 201,
        statusText: 'Created',
      });
      await settle();
    }
  });

  it('AC-2.9: cuando el backend confirma, la Task nueva es la primera tarjeta de "Pendientes"', async () => {
    await respond([
      task({
        id: 'old',
        title: 'Vieja',
        createdAt: '2026-12-01T10:00:00.000Z',
      }),
    ]);
    await type('  Comprar leche  ');
    await pressEnter();
    await confirmCreation(
      task({
        id: 'new',
        title: 'Comprar leche',
        createdAt: '2026-12-13T10:00:00.000Z',
      }),
    );

    expect(cardTitles('Pendientes')).toEqual(['Comprar leche', 'Vieja']);
    expect(counter('Pendientes')).toBe('2');
  });

  it('AC-2.9: al crear la primera Task desaparece "No hay tareas todavía"', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await confirmCreation(task({ id: 'n1' }));

    expect(emptySlot('Pendientes')).toBeUndefined();
    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);
  });

  it('AC-2.10: cuando el backend confirma, el title field queda vacío y con foco', async () => {
    await respond([]);
    await type('  Comprar leche  ');
    await pressEnter();
    await confirmCreation(task({ id: 'n1' }));

    expect(titleInput().value).toBe('');
    expect(charCounter().textContent?.trim()).toBe('0/200');
    expect(document.activeElement).toBe(titleInput());
  });

  it.each([
    ['vacío', ''],
    ['de solo espacios', '   '],
  ])(
    'AC-2.11: Enter con el campo %s no envía ningún request, no muestra banner y deja el tablero igual',
    async (_case, text) => {
      await respond([task({ id: 'old', title: 'Vieja' })]);
      await type(text);
      await pressEnter();

      http.expectNone({ method: 'POST', url: '/api/tasks' });
      expect(banner()).toBeNull();
      expect(cardTitles('Pendientes')).toEqual(['Vieja']);
      expect(titleInput().value).toBe(text);
    },
  );

  it('AC-2.12: el title field tiene maxlength 200 y con 200 caracteres muestra "200/200"', async () => {
    await respond([]);

    expect(titleInput().getAttribute('maxlength')).toBe('200');
    expect(titleInput().maxLength).toBe(200);

    await type('a'.repeat(200));
    expect(charCounter().textContent?.trim()).toBe('200/200');
  });

  it('AC-2.13: el character counter arranca en "0/200" y cuenta los caracteres escritos', async () => {
    expect(charCounter().textContent?.trim()).toBe('0/200');

    await respond([]);
    await type('Comprar leche');

    expect(charCounter().textContent?.trim()).toBe('13/200');
  });

  it('AC-2.14: el character counter pasa al color danger desde 180 caracteres', async () => {
    await respond([]);

    for (const length of [0, 13, 179]) {
      await type('a'.repeat(length));
      expect(charCounter().classList.contains('near-limit')).toBe(false);
    }
    for (const length of [180, 200]) {
      await type('a'.repeat(length));
      expect(charCounter().textContent?.trim()).toBe(`${length}/200`);
      expect(charCounter().classList.contains('near-limit')).toBe(true);
    }
  });

  it('AC-2.15: dos creaciones con el mismo title muestran dos task cards', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await confirmCreation(
      task({ id: 'n1', createdAt: '2026-12-05T10:00:00.000Z' }),
    );
    await type('Comprar leche');
    await pressEnter();
    await confirmCreation(
      task({ id: 'n2', createdAt: '2026-12-05T11:00:00.000Z' }),
    );

    expect(cardTitles('Pendientes')).toEqual([
      'Comprar leche',
      'Comprar leche',
    ]);
    expect(counter('Pendientes')).toBe('2');
  });

  it.each([400, 500])(
    'AC-2.18: si POST /api/tasks responde %i muestra "No se pudo agregar la tarea. Probá de nuevo." y no el body del error',
    async (status) => {
      await respond([]);
      await type('Comprar leche');
      await pressEnter();
      await failCreation(status);

      expect(banner()?.querySelector('.message')?.textContent?.trim()).toBe(
        CREATE_ERROR,
      );
      expect(page.textContent).not.toContain('boom del backend');
    },
  );

  it('AC-2.18: si POST /api/tasks falla por error de red muestra el action error banner', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    postRequest().error(new ProgressEvent('error'));
    await settle();

    expect(banner()?.textContent).toContain(CREATE_ERROR);
  });

  it('AC-2.18: el action error banner aparece entre el título y el tablero', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await failCreation(500);

    const title = page.querySelector('h1') as HTMLElement;
    const board = page.querySelector('.board') as HTMLElement;
    const shown = banner() as HTMLElement;
    expect(
      title.compareDocumentPosition(shown) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      shown.compareDocumentPosition(board) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('AC-2.19: si la creación falla el tablero queda igual', async () => {
    await respond([task({ id: 'old', title: 'Vieja' })]);
    await type('Comprar leche');
    await pressEnter();
    await failCreation(500);

    expect(cardTitles('Pendientes')).toEqual(['Vieja']);
    expect(counter('Pendientes')).toBe('1');
    expect(counter('Completadas')).toBe('0');
    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);
  });

  it('AC-2.20: si la creación falla el title escrito sigue en el campo, con foco, y otro Enter reintenta', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await failCreation(500);

    expect(titleInput().value).toBe('Comprar leche');
    expect(charCounter().textContent?.trim()).toBe('13/200');
    expect(document.activeElement).toBe(titleInput());

    await pressEnter();
    expect(postRequest().request.body).toEqual({ title: 'Comprar leche' });
  });

  it('AC-2.21: un click en "×" oculta el action error banner', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await failCreation(500);
    expect(banner()).toBeTruthy();

    // El click con el mouse no le saca el foco al title field.
    const mousedown = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    });
    closeButton()?.dispatchEvent(mousedown);
    expect(mousedown.defaultPrevented).toBe(true);

    closeButton()?.click();
    await fixture.whenStable();

    expect(banner()).toBeNull();
    expect(titleInput().value).toBe('Comprar leche');
    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-2.22: una creación que termina bien oculta el action error banner', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await failCreation(500);
    expect(banner()).toBeTruthy();

    await pressEnter();
    await confirmCreation(task({ id: 'n1' }));

    expect(banner()).toBeNull();
    expect(cardTitles('Pendientes')).toEqual(['Comprar leche']);
  });

  it('AC-2.23: durante la carga inicial Enter no envía ningún request y el texto sigue en el campo', async () => {
    await type('Comprar leche');
    await pressEnter();

    http.expectNone({ method: 'POST', url: '/api/tasks' });
    expect(titleInput().value).toBe('Comprar leche');
    expect(banner()).toBeNull();

    await respond([]);
    expect(cardTitles('Pendientes')).toEqual([]);
  });

  it('AC-2.24: con un POST /api/tasks sin responder, un segundo Enter no envía otro request ni agrega una tarjeta', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await pressEnter();

    const request = postRequest(); // falla si hay más de un POST
    expect(cardTitles('Pendientes')).toEqual([]);
    expect(titleInput().value).toBe('Comprar leche');

    request.flush(task({ id: 'n1' }), { status: 201, statusText: 'Created' });
    await settle();
    expect(cardTitles('Pendientes')).toEqual(['Comprar leche']);
  });

  it('AC-2.24: lo escrito mientras el POST /api/tasks espera respuesta no se borra al confirmar', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await type('Comprar leche y pan');
    await confirmCreation(task({ id: 'n1' }));

    expect(cardTitles('Pendientes')).toEqual(['Comprar leche']);
    expect(titleInput().value).toBe('Comprar leche y pan');
  });

  it('AC-2.25: el title field muestra el placeholder "¿Qué hay que hacer?" y es el primer elemento de "Pendientes"', async () => {
    expect(titleInput().placeholder).toBe('¿Qué hay que hacer?');
    const firstWhileLoading =
      column('Pendientes').querySelector('.column-body')?.firstElementChild;
    expect(firstWhileLoading?.tagName.toLowerCase()).toBe('app-title-field');

    await respond([task({})]);

    const first =
      column('Pendientes').querySelector('.column-body')?.firstElementChild;
    expect(first?.tagName.toLowerCase()).toBe('app-title-field');
    expect(column('Completadas').querySelector('input')).toBeNull();
  });

  it('AC-2.26: muestra "Enter para agregar" debajo del title field y no hay botón "Agregar"', async () => {
    await respond([]);

    const help = page.querySelector('app-title-field .help') as HTMLElement;
    expect(help.textContent?.trim()).toBe('Enter para agregar');
    expect(
      titleInput().compareDocumentPosition(help) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(page.querySelectorAll('button').length).toBe(0);
    expect(page.textContent).not.toContain('Agregar');
  });

  it('AC-2.27: el action error banner lleva role="alert"', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await failCreation(400);

    expect(banner()?.getAttribute('role')).toBe('alert');
  });

  it('AC-2.29: el botón "×" del action error banner tiene el nombre accesible "Cerrar"', async () => {
    await respond([]);
    await type('Comprar leche');
    await pressEnter();
    await failCreation(500);

    const close = closeButton();
    expect(close).toBeTruthy();
    expect(close?.textContent?.trim()).toBe('×');
    expect(close?.getAttribute('aria-label')).toBe('Cerrar');
    expect(banner()?.contains(close)).toBe(true);
  });

  // ---- Story 3: completar y reabrir ----

  const done = (over: Partial<TaskDto>): TaskDto =>
    task({
      completed: true,
      completedAt: '2026-12-10T10:00:00.000Z',
      ...over,
    });
  const card = (title: string) => {
    const found = Array.from(page.querySelectorAll('app-task-card')).find(
      (c) => c.querySelector('.title')?.textContent?.trim() === title,
    );
    if (!found) throw new Error(`No existe la task card ${title}`);
    return found;
  };
  const checkbox = (title: string) => {
    const found = card(title).querySelector('input');
    if (!found) throw new Error(`La task card ${title} no tiene checkbox`);
    return found;
  };
  const columnOf = (title: string) =>
    card(title)
      .closest('app-column')
      ?.querySelector('.column-name')
      ?.textContent?.trim();
  const struck = (title: string) => card(title).classList.contains('done');

  async function clickCheckbox(title: string): Promise<void> {
    checkbox(title).click();
    await settle();
  }

  const completeRequest = (id: string) =>
    http.expectOne({ method: 'POST', url: `/api/tasks/${id}/complete` });
  const reopenRequest = (id: string) =>
    http.expectOne({ method: 'POST', url: `/api/tasks/${id}/reopen` });

  /** Recarga: una página nueva, con un TaskStore nuevo. */
  async function reload(): Promise<void> {
    fixture.destroy();
    http.verify();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  const leche = task({
    id: 'leche',
    title: 'Comprar leche',
    createdAt: '2026-12-02T10:00:00.000Z',
  });
  const lecheDone: TaskDto = {
    ...leche,
    completed: true,
    completedAt: '2026-12-13T10:00:00.000Z',
  };
  const board = [
    task({ id: 'new', title: 'Nueva', createdAt: '2026-12-03T10:00:00.000Z' }),
    leche,
    task({ id: 'old', title: 'Vieja', createdAt: '2026-12-01T10:00:00.000Z' }),
    done({
      id: 'c1',
      title: 'Completada antes',
      completedAt: '2026-12-04T10:00:00.000Z',
    }),
  ];

  it('AC-3.1: un click en el checkbox de una pendiente envía un solo POST /api/tasks/:id/complete, sin body ni GET /api/tasks, y no mueve la tarjeta hasta la respuesta', async () => {
    await respond(board);

    await clickCheckbox('Comprar leche');

    const sent = completeRequest('leche'); // falla si hay más de un request
    expect(sent.request.body).toBeNull();
    expect(columnOf('Comprar leche')).toBe('Pendientes');
    expect(checkbox('Comprar leche').checked).toBe(false);
    expect(counter('Pendientes')).toBe('3');
    expect(counter('Completadas')).toBe('1');

    sent.flush(lecheDone);
    await settle();

    expect(columnOf('Comprar leche')).toBe('Completadas');
    expect(checkbox('Comprar leche').checked).toBe(true);
    http.expectNone({ method: 'GET', url: '/api/tasks' });
  });

  const checkboxZone = (title: string) => {
    const found = checkbox(title).closest('label');
    if (!found)
      throw new Error(`El checkbox de ${title} no tiene zona de click`);
    return found;
  };

  it('BUG-05: un click en la zona que rodea al checkbox de una pendiente envía un solo POST /api/tasks/:id/complete y no cambia la marca hasta la respuesta', async () => {
    await respond(board);

    checkboxZone('Comprar leche').click();
    await settle();

    const sent = completeRequest('leche'); // falla si hay más de un request
    expect(checkbox('Comprar leche').checked).toBe(false);

    sent.flush(lecheDone);
    await settle();

    expect(columnOf('Comprar leche')).toBe('Completadas');
    expect(checkbox('Comprar leche').checked).toBe(true);
  });

  it('BUG-05: un click en la zona que rodea al checkbox de una completada envía un solo POST /api/tasks/:id/reopen', async () => {
    await respond(board);

    checkboxZone('Completada antes').click();
    await settle();

    reopenRequest('c1'); // falla si hay más de un request
    expect(checkbox('Completada antes').checked).toBe(true);
  });

  it('BUG-04: con la zona de click, un click directo en el checkbox sigue enviando un solo request', async () => {
    await respond(board);

    await clickCheckbox('Comprar leche');

    completeRequest('leche'); // falla si hay más de un request
  });

  it('AC-3.3: cuando el backend confirma, la tarjeta es la primera de "Completadas" y los dos contadores cambian', async () => {
    await respond(board);

    await clickCheckbox('Comprar leche');
    completeRequest('leche').flush(lecheDone);
    await settle();

    expect(cardTitles('Completadas')).toEqual([
      'Comprar leche',
      'Completada antes',
    ]);
    expect(cardTitles('Pendientes')).toEqual(['Nueva', 'Vieja']);
    expect(counter('Pendientes')).toBe('2');
    expect(counter('Completadas')).toBe('2');
  });

  it('AC-3.3: al completar la primera Task desaparece "Lo que completes aparece acá"', async () => {
    await respond([leche]);
    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);

    await clickCheckbox('Comprar leche');
    completeRequest('leche').flush(lecheDone);
    await settle();

    expect(emptySlot('Completadas')).toBeUndefined();
    expect(cardTitles('Completadas')).toEqual(['Comprar leche']);
  });

  it('AC-3.4: "Completadas" ordena las task cards de la completada más reciente a la más antigua', async () => {
    await respond([
      done({
        id: 'b',
        title: 'Segunda',
        completedAt: '2026-12-05T10:00:00.000Z',
      }),
      done({
        id: 'c',
        title: 'Tercera',
        completedAt: '2026-12-06T10:00:00.000Z',
      }),
      done({
        id: 'a',
        title: 'Primera',
        completedAt: '2026-12-04T10:00:00.000Z',
      }),
    ]);

    expect(cardTitles('Completadas')).toEqual([
      'Tercera',
      'Segunda',
      'Primera',
    ]);
    expect(counter('Completadas')).toBe('3');
  });

  it('AC-3.5: el title de una completada va tachado y el de una pendiente no', async () => {
    await respond(board);

    expect(struck('Completada antes')).toBe(true);
    expect(struck('Comprar leche')).toBe(false);

    await clickCheckbox('Comprar leche');
    expect(struck('Comprar leche')).toBe(false); // todavía sin respuesta
    completeRequest('leche').flush(lecheDone);
    await settle();

    expect(struck('Comprar leche')).toBe(true);
  });

  it('AC-3.6: un click en el checkbox de una completada envía un solo POST /api/tasks/:id/reopen y la tarjeta vuelve a "Pendientes" sin tachar', async () => {
    await respond([lecheDone]);

    await clickCheckbox('Comprar leche');

    const sent = reopenRequest('leche'); // falla si hay más de un request
    expect(sent.request.body).toBeNull();
    expect(columnOf('Comprar leche')).toBe('Completadas');
    expect(checkbox('Comprar leche').checked).toBe(true);

    sent.flush(leche);
    await settle();

    expect(columnOf('Comprar leche')).toBe('Pendientes');
    expect(struck('Comprar leche')).toBe(false);
    expect(checkbox('Comprar leche').checked).toBe(false);
    expect(counter('Pendientes')).toBe('1');
    expect(counter('Completadas')).toBe('0');
    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);
    http.expectNone({ method: 'GET', url: '/api/tasks' });
  });

  it('AC-3.8: al reabrir, la tarjeta vuelve a su lugar en "Pendientes" según su createdAt, entre las dos pendientes', async () => {
    await respond([board[0], lecheDone, board[2]]);
    expect(cardTitles('Pendientes')).toEqual(['Nueva', 'Vieja']);

    await clickCheckbox('Comprar leche');
    reopenRequest('leche').flush(leche);
    await settle();

    expect(cardTitles('Pendientes')).toEqual([
      'Nueva',
      'Comprar leche',
      'Vieja',
    ]);
    expect(cardTitles('Completadas')).toEqual([]);
  });

  it('AC-3.9: tras recargar la página cada tarjeta sigue en la misma columna y posición', async () => {
    await respond(board);
    await clickCheckbox('Comprar leche');
    completeRequest('leche').flush(lecheDone);
    await settle();
    const pendingBefore = cardTitles('Pendientes');
    const completedBefore = cardTitles('Completadas');

    await reload();
    // El backend devuelve lo guardado, sin un orden garantizado.
    await respond([board[3], board[2], lecheDone, board[0]]);

    expect(pendingBefore).toEqual(['Nueva', 'Vieja']);
    expect(completedBefore).toEqual(['Comprar leche', 'Completada antes']);
    expect(cardTitles('Pendientes')).toEqual(pendingBefore);
    expect(cardTitles('Completadas')).toEqual(completedBefore);
    expect(struck('Comprar leche')).toBe(true);
  });

  it('AC-3.10: con solo completadas muestra "Nada pendiente" en "Pendientes" y no "No hay tareas todavía"', async () => {
    await respond([lecheDone]);

    expect(emptySlot('Pendientes')).toBe(NOTHING_PENDING);
    expect(page.textContent).not.toContain(EMPTY_PENDING);
    expect(counter('Pendientes')).toBe('0');
  });

  it('AC-3.10: al completar la última pendiente aparece "Nada pendiente", y al reabrirla desaparece', async () => {
    await respond([leche]);
    expect(emptySlot('Pendientes')).toBeUndefined();

    await clickCheckbox('Comprar leche');
    completeRequest('leche').flush(lecheDone);
    await settle();
    expect(emptySlot('Pendientes')).toBe(NOTHING_PENDING);

    await clickCheckbox('Comprar leche');
    reopenRequest('leche').flush(leche);
    await settle();
    expect(emptySlot('Pendientes')).toBeUndefined();
    expect(page.textContent).not.toContain(NOTHING_PENDING);
  });

  it('AC-3.11: con el request sin responder, un segundo click en el checkbox no envía otro request y deja tarjeta y contadores igual', async () => {
    await respond(board);

    await clickCheckbox('Comprar leche');
    await clickCheckbox('Comprar leche');

    const sent = completeRequest('leche'); // falla si hay más de un request
    http.expectNone({ method: 'POST', url: '/api/tasks/leche/reopen' });
    expect(columnOf('Comprar leche')).toBe('Pendientes');
    expect(checkbox('Comprar leche').checked).toBe(false);
    expect(checkbox('Comprar leche').disabled).toBe(false);
    expect(counter('Pendientes')).toBe('3');
    expect(counter('Completadas')).toBe('1');

    sent.flush(lecheDone);
    await settle();
    expect(columnOf('Comprar leche')).toBe('Completadas');
  });

  it.each([404, 500])(
    'AC-3.12, AC-3.14: si completar responde %i muestra "No se pudo completar la tarea. Probá de nuevo." y la tarjeta sigue en "Pendientes" sin marcar',
    async (status) => {
      await respond(board);

      await clickCheckbox('Comprar leche');
      completeRequest('leche').flush(
        { message: 'boom del backend' },
        { status, statusText: 'Error' },
      );
      await settle();

      expect(banner()?.querySelector('.message')?.textContent?.trim()).toBe(
        COMPLETE_ERROR,
      );
      expect(page.textContent).not.toContain('boom del backend');
      expect(cardTitles('Pendientes')).toEqual([
        'Nueva',
        'Comprar leche',
        'Vieja',
      ]);
      expect(cardTitles('Completadas')).toEqual(['Completada antes']);
      expect(checkbox('Comprar leche').checked).toBe(false);
      expect(struck('Comprar leche')).toBe(false);
      expect(counter('Pendientes')).toBe('3');
      expect(counter('Completadas')).toBe('1');
    },
  );

  it('AC-3.12, AC-3.14: si completar falla por error de red muestra el banner de completar y el tablero queda igual', async () => {
    await respond(board);

    await clickCheckbox('Comprar leche');
    completeRequest('leche').error(new ProgressEvent('error'));
    await settle();

    expect(banner()?.textContent).toContain(COMPLETE_ERROR);
    expect(columnOf('Comprar leche')).toBe('Pendientes');
    expect(checkbox('Comprar leche').checked).toBe(false);
  });

  it('AC-3.12: tras una falla de crear y luego una de completar, el banner muestra solo el texto de completar', async () => {
    await respond(board);
    await type('Comprar pan');
    await pressEnter();
    await failCreation(500);
    expect(banner()?.textContent).toContain(CREATE_ERROR);

    await clickCheckbox('Comprar leche');
    completeRequest('leche').flush(null, { status: 500, statusText: 'Error' });
    await settle();

    expect(page.querySelectorAll('app-error-banner')).toHaveLength(1);
    expect(banner()?.querySelector('.message')?.textContent?.trim()).toBe(
      COMPLETE_ERROR,
    );
    expect(page.textContent).not.toContain(CREATE_ERROR);
  });

  it.each([404, 500])(
    'AC-3.13, AC-3.14: si reabrir responde %i muestra "No se pudo reabrir la tarea. Probá de nuevo." y la tarjeta sigue en "Completadas" marcada',
    async (status) => {
      await respond(board);

      await clickCheckbox('Completada antes');
      reopenRequest('c1').flush(
        { message: 'boom del backend' },
        { status, statusText: 'Error' },
      );
      await settle();

      expect(banner()?.querySelector('.message')?.textContent?.trim()).toBe(
        REOPEN_ERROR,
      );
      expect(page.textContent).not.toContain('boom del backend');
      expect(cardTitles('Completadas')).toEqual(['Completada antes']);
      expect(cardTitles('Pendientes')).toEqual([
        'Nueva',
        'Comprar leche',
        'Vieja',
      ]);
      expect(checkbox('Completada antes').checked).toBe(true);
      expect(struck('Completada antes')).toBe(true);
      expect(counter('Pendientes')).toBe('3');
      expect(counter('Completadas')).toBe('1');
    },
  );

  it('AC-3.13, AC-3.14: si reabrir falla por error de red muestra el banner de reabrir y el tablero queda igual', async () => {
    await respond(board);

    await clickCheckbox('Completada antes');
    reopenRequest('c1').error(new ProgressEvent('error'));
    await settle();

    expect(banner()?.textContent).toContain(REOPEN_ERROR);
    expect(columnOf('Completada antes')).toBe('Completadas');
    expect(checkbox('Completada antes').checked).toBe(true);
  });

  it('AC-3.12: un completar que termina bien oculta el action error banner', async () => {
    await respond(board);
    await clickCheckbox('Comprar leche');
    completeRequest('leche').flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(banner()).toBeTruthy();

    await clickCheckbox('Comprar leche');
    completeRequest('leche').flush(lecheDone);
    await settle();

    expect(banner()).toBeNull();
    expect(columnOf('Comprar leche')).toBe('Completadas');
  });

  it('AC-3.18: el checkbox es un input de tipo checkbox, a la izquierda del title, y activarlo envía el request', async () => {
    await respond(board);

    const box = checkbox('Comprar leche');
    expect(box.tagName).toBe('INPUT');
    expect(box.type).toBe('checkbox');
    expect(box.disabled).toBe(false);
    // El primer elemento de la tarjeta es la zona de click, que solo tiene al checkbox.
    expect(card('Comprar leche').firstElementChild).toBe(box.parentElement);
    expect(box.parentElement?.children.length).toBe(1);
    expect(card('Comprar leche').querySelector('[role="checkbox"]')).toBeNull();

    // jsdom no convierte Espacio en click; en el navegador, Espacio sobre un
    // checkbox nativo dispara este mismo click.
    box.focus();
    expect(document.activeElement).toBe(box);
    box.click();
    await settle();

    completeRequest('leche').flush(lecheDone);
    await settle();
    expect(columnOf('Comprar leche')).toBe('Completadas');
  });

  it('AC-3.19: el checkbox de una pendiente tiene el nombre accesible "Completar: {title}"', async () => {
    await respond(board);

    expect(checkbox('Comprar leche').getAttribute('aria-label')).toBe(
      'Completar: Comprar leche',
    );
  });

  it('AC-3.20: el checkbox de una completada tiene el nombre accesible "Reabrir: {title}"', async () => {
    await respond([lecheDone]);

    expect(checkbox('Comprar leche').getAttribute('aria-label')).toBe(
      'Reabrir: Comprar leche',
    );
  });

  // ---- Story 4: borrar ----

  const QUESTION =
    '¿Borrar “Comprar leche”? Es permanente, no se puede deshacer.';

  const deleteButton = (title: string) => {
    const found = card(title).querySelector<HTMLButtonElement>(
      'button[aria-label="Borrar tarea"]',
    );
    if (!found) throw new Error(`La task card ${title} no tiene delete button`);
    return found;
  };
  const confirmations = () =>
    Array.from(page.querySelectorAll<HTMLElement>('app-task-card')).filter(
      (c) => c.querySelector('.confirmation'),
    );
  /** La única tarjeta en delete confirmation. */
  const confirmation = () => {
    const open = confirmations();
    if (open.length !== 1) {
      throw new Error(`Hay ${open.length} tarjetas en delete confirmation`);
    }
    return open[0];
  };
  const confirmationButton = (text: 'Borrar' | 'Cancelar') => {
    const found = Array.from(confirmation().querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === text,
    );
    if (!found) throw new Error(`No existe el botón ${text}`);
    return found;
  };
  const deleteRequest = (id: string) =>
    http.expectOne({ method: 'DELETE', url: `/api/tasks/${id}` });
  const expectNoDelete = () =>
    http.expectNone((request) => request.method === 'DELETE');

  async function openConfirmation(title: string): Promise<void> {
    deleteButton(title).click();
    await settle();
  }

  async function click(text: 'Borrar' | 'Cancelar'): Promise<void> {
    confirmationButton(text).click();
    await settle();
  }

  async function pressEscape(target: EventTarget = document): Promise<void> {
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await settle();
  }

  async function confirmDeletion(id: string): Promise<void> {
    deleteRequest(id).flush(null, { status: 204, statusText: 'No Content' });
    await settle();
  }

  it('AC-4.1, AC-4.2, AC-4.18: cada task card, pendiente o completada, tiene un button "Borrar tarea" a la derecha del title', async () => {
    await respond(board);

    for (const title of ['Comprar leche', 'Completada antes']) {
      const button = deleteButton(title);
      expect(button.tagName).toBe('BUTTON');
      expect(button.type).toBe('button');
      expect(button.getAttribute('aria-label')).toBe('Borrar tarea');
      expect(button.disabled).toBe(false);
      expect(card(title).lastElementChild).toBe(button);
      expect(card(title).querySelectorAll('button')).toHaveLength(1);
    }
    expect(columnOf('Comprar leche')).toBe('Pendientes');
    expect(columnOf('Completada antes')).toBe('Completadas');
    // El "✕" sale del CSS: no se suma al texto de la tarjeta.
    expect(deleteButton('Comprar leche').textContent?.trim()).toBe('');
  });

  it('AC-4.2: el delete button se puede enfocar con el teclado, y enfocarlo no abre la confirmación', async () => {
    await respond(board);

    // jsdom no aplica :hover ni :focus-within; la visibilidad es del CSS.
    const button = deleteButton('Comprar leche');
    button.focus();
    await settle();

    expect(document.activeElement).toBe(button);
    expect(button.tabIndex).toBe(0);
    expect(confirmations()).toHaveLength(0);
  });

  it('AC-4.3, AC-4.4, AC-4.5: un click en el delete button cambia el contenido de la tarjeta por la pregunta, "Borrar" y "Cancelar", sin enviar ningún request', async () => {
    await respond(board);

    await openConfirmation('Comprar leche');

    const open = confirmation();
    expect(open.querySelector('.question')?.textContent?.trim()).toBe(QUESTION);
    expect(
      Array.from(open.querySelectorAll('button')).map((b) =>
        b.textContent?.trim(),
      ),
    ).toEqual(['Borrar', 'Cancelar']);
    expect(open.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      `${QUESTION} Borrar Cancelar`,
    );
    expect(open.querySelector('input')).toBeNull();
    expect(open.querySelector('.title')).toBeNull();
    expect(open.querySelector('button[aria-label="Borrar tarea"]')).toBeNull();
    expectNoDelete();
  });

  it('AC-4.3: la tarjeta en confirmación sigue en su columna y posición, y el contador no cambia', async () => {
    await respond(board);

    await openConfirmation('Comprar leche');

    const cards = Array.from(
      column('Pendientes').querySelectorAll('app-task-card'),
    );
    expect(cards).toHaveLength(3);
    expect(cards[1]).toBe(confirmation());
    expect(counter('Pendientes')).toBe('3');
    expect(counter('Completadas')).toBe('1');
  });

  it('AC-4.3: una tarjeta completada también abre su confirmación, con su title entre comillas “ ”', async () => {
    await respond(board);

    await openConfirmation('Completada antes');

    expect(confirmation().querySelector('.question')?.textContent?.trim()).toBe(
      '¿Borrar “Completada antes”? Es permanente, no se puede deshacer.',
    );
    expect(confirmation().closest('app-column')).toBe(column('Completadas'));
  });

  it('AC-4.4: al abrir la confirmación el foco va a "Cancelar"', async () => {
    await respond(board);

    await openConfirmation('Comprar leche');

    expect(document.activeElement).toBe(confirmationButton('Cancelar'));
  });

  it('AC-4.5, AC-4.18: la confirmación vive dentro de la tarjeta, sin ventana modal ni window.confirm, y "Borrar" y "Cancelar" son button reales', async () => {
    const nativeConfirm = vi.fn(() => true);
    vi.stubGlobal('confirm', nativeConfirm);
    try {
      await respond(board);

      await openConfirmation('Comprar leche');

      expect(
        document.querySelector('dialog, [role="dialog"], [aria-modal]'),
      ).toBeNull();
      expect(
        page.querySelectorAll('.confirmation, .question, .actions'),
      ).toHaveLength(3);
      for (const text of ['Borrar', 'Cancelar'] as const) {
        const button = confirmationButton(text);
        expect(button.tagName).toBe('BUTTON');
        expect(button.type).toBe('button');
        expect(button.disabled).toBe(false);
        expect(confirmation().contains(button)).toBe(true);
      }

      await click('Borrar');
      await confirmDeletion('leche');
      expect(nativeConfirm).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('AC-4.6: abrir la confirmación de otra tarjeta cierra la anterior', async () => {
    await respond(board);

    await openConfirmation('Comprar leche');
    await openConfirmation('Vieja');

    expect(confirmation().querySelector('.question')?.textContent).toContain(
      '“Vieja”',
    );
    expect(card('Comprar leche').querySelector('.confirmation')).toBeNull();
    expect(checkbox('Comprar leche')).toBeTruthy();
    expect(deleteButton('Comprar leche')).toBeTruthy();
    expect(document.activeElement).toBe(confirmationButton('Cancelar'));
    expectNoDelete();
  });

  it('AC-4.6: abrir una confirmación en "Completadas" cierra la de "Pendientes"', async () => {
    await respond(board);

    await openConfirmation('Comprar leche');
    await openConfirmation('Completada antes');

    expect(confirmation().closest('app-column')).toBe(column('Completadas'));
    expect(cardTitles('Pendientes')).toEqual([
      'Nueva',
      'Comprar leche',
      'Vieja',
    ]);
  });

  it('AC-4.7, AC-4.9: "Borrar" envía un solo DELETE /api/tasks/:id sin body y no saca la tarjeta hasta la respuesta', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');

    await click('Borrar');

    const sent = deleteRequest('leche'); // falla si hay más de un request
    expect(sent.request.body).toBeNull();
    expect(confirmation()).toBeTruthy(); // sin actualización optimista
    expect(counter('Pendientes')).toBe('3');

    sent.flush(null, { status: 204, statusText: 'No Content' });
    await settle();

    expect(cardTitles('Pendientes')).toEqual(['Nueva', 'Vieja']);
  });

  it('AC-4.9: con el 204 la tarjeta desaparece, el contador de su columna baja en 1 y no se pide GET /api/tasks', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');
    await click('Borrar');

    await confirmDeletion('leche');

    expect(page.textContent).not.toContain('Comprar leche');
    expect(confirmations()).toHaveLength(0);
    expect(cardTitles('Pendientes')).toEqual(['Nueva', 'Vieja']);
    expect(cardTitles('Completadas')).toEqual(['Completada antes']);
    expect(counter('Pendientes')).toBe('2');
    expect(counter('Completadas')).toBe('1');
    expect(banner()).toBeNull();
    http.expectNone({ method: 'GET', url: '/api/tasks' });
  });

  it('AC-4.9: borrar una completada baja el contador de "Completadas"', async () => {
    await respond(board);
    await openConfirmation('Completada antes');
    await click('Borrar');

    await confirmDeletion('c1');

    expect(cardTitles('Completadas')).toEqual([]);
    expect(counter('Completadas')).toBe('0');
    expect(counter('Pendientes')).toBe('3');
    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);
  });

  it('AC-4.9: un borrado que termina bien oculta el action error banner', async () => {
    await respond(board);
    await clickCheckbox('Nueva');
    completeRequest('new').flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(banner()).toBeTruthy();

    await openConfirmation('Comprar leche');
    await click('Borrar');
    await confirmDeletion('leche');

    expect(banner()).toBeNull();
  });

  it('AC-4.17: tras un borrado exitoso el foco va al title field', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');
    await click('Borrar');

    await confirmDeletion('leche');

    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-4.11, AC-4.16: "Cancelar" devuelve la tarjeta a su contenido, sin ningún request, y el foco va al title field', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');

    await click('Cancelar');

    expect(confirmations()).toHaveLength(0);
    expect(checkbox('Comprar leche').checked).toBe(false);
    expect(deleteButton('Comprar leche')).toBeTruthy();
    expect(cardTitles('Pendientes')).toEqual([
      'Nueva',
      'Comprar leche',
      'Vieja',
    ]);
    expect(counter('Pendientes')).toBe('3');
    expect(banner()).toBeNull();
    expectNoDelete();
    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-4.11, AC-4.16: Escape devuelve la tarjeta a su contenido, sin ningún request, y el foco va al title field', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');

    await pressEscape(confirmationButton('Cancelar'));

    expect(confirmations()).toHaveLength(0);
    expect(cardTitles('Pendientes')).toEqual([
      'Nueva',
      'Comprar leche',
      'Vieja',
    ]);
    expectNoDelete();
    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-4.11: Escape cancela aunque el foco haya salido de la tarjeta', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');
    checkbox('Vieja').focus();

    await pressEscape();

    expect(confirmations()).toHaveLength(0);
    expectNoDelete();
    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-4.11: sin confirmación abierta Escape no hace nada', async () => {
    await respond(board);
    const box = checkbox('Vieja');
    box.focus();

    await pressEscape();

    expect(document.activeElement).toBe(box);
    expect(confirmations()).toHaveLength(0);
    expectNoDelete();
  });

  it('AC-4.11: tras cancelar, la confirmación se puede volver a abrir y borrar', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');
    await click('Cancelar');

    await openConfirmation('Comprar leche');
    await click('Borrar');
    await confirmDeletion('leche');

    expect(cardTitles('Pendientes')).toEqual(['Nueva', 'Vieja']);
  });

  it('AC-4.12: con el DELETE sin responder, otro click en "Borrar" no envía otro request', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');

    await click('Borrar');
    await click('Borrar');

    const sent = deleteRequest('leche'); // falla si hay más de un request
    expect(confirmation()).toBeTruthy();
    expect(confirmationButton('Borrar').disabled).toBe(false);

    sent.flush(null, { status: 204, statusText: 'No Content' });
    await settle();
    expect(cardTitles('Pendientes')).toEqual(['Nueva', 'Vieja']);
    expect(counter('Pendientes')).toBe('2');
  });

  it('AC-4.12, AC-4.19: con el DELETE sin responder, "Cancelar" y Escape no cierran la confirmación ni mueven el foco, y con el 204 la tarjeta desaparece', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');
    await click('Borrar');
    const borrar = confirmationButton('Borrar');
    borrar.focus();

    await click('Cancelar');
    await pressEscape();

    expect(confirmation().querySelector('.question')?.textContent?.trim()).toBe(
      QUESTION,
    );
    expect(document.activeElement).toBe(borrar);
    expect(counter('Pendientes')).toBe('3');

    await confirmDeletion('leche'); // falla si hay más de un request

    expect(cardTitles('Pendientes')).toEqual(['Nueva', 'Vieja']);
    expect(confirmations()).toHaveLength(0);
    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-4.12: un completar sin responder en otra tarjeta no frena el borrado', async () => {
    await respond(board);
    await clickCheckbox('Nueva');
    await openConfirmation('Comprar leche');
    await click('Borrar');

    await confirmDeletion('leche');
    completeRequest('new').flush(
      done({
        id: 'new',
        title: 'Nueva',
        completedAt: '2026-12-13T10:00:00.000Z',
      }),
    );
    await settle();

    expect(cardTitles('Pendientes')).toEqual(['Vieja']);
    expect(cardTitles('Completadas')).toEqual(['Nueva', 'Completada antes']);
  });

  it.each([404, 500])(
    'AC-4.13, AC-4.14: si DELETE responde %i muestra "No se pudo borrar la tarea. Probá de nuevo.", la tarjeta sigue en su columna y posición con su contenido normal, y el foco va al title field',
    async (status) => {
      await respond(board);
      await openConfirmation('Comprar leche');
      await click('Borrar');

      deleteRequest('leche').flush(
        { message: 'boom del backend' },
        { status, statusText: 'Error' },
      );
      await settle();

      expect(banner()?.querySelector('.message')?.textContent?.trim()).toBe(
        DELETE_ERROR,
      );
      expect(page.textContent).not.toContain('boom del backend');
      expect(confirmations()).toHaveLength(0);
      expect(cardTitles('Pendientes')).toEqual([
        'Nueva',
        'Comprar leche',
        'Vieja',
      ]);
      expect(cardTitles('Completadas')).toEqual(['Completada antes']);
      expect(checkbox('Comprar leche').checked).toBe(false);
      expect(deleteButton('Comprar leche')).toBeTruthy();
      expect(counter('Pendientes')).toBe('3');
      expect(counter('Completadas')).toBe('1');
      expect(document.activeElement).toBe(titleInput());
      http.expectNone({ method: 'GET', url: '/api/tasks' });
    },
  );

  it('AC-4.13, AC-4.14: si DELETE falla por error de red muestra el banner de borrar y la tarjeta completada sigue en "Completadas", tachada', async () => {
    await respond(board);
    await openConfirmation('Completada antes');
    await click('Borrar');

    deleteRequest('c1').error(new ProgressEvent('error'));
    await settle();

    expect(banner()?.textContent).toContain(DELETE_ERROR);
    expect(confirmations()).toHaveLength(0);
    expect(columnOf('Completada antes')).toBe('Completadas');
    expect(struck('Completada antes')).toBe(true);
    expect(checkbox('Completada antes').checked).toBe(true);
    expect(counter('Completadas')).toBe('1');
    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-4.13: tras una falla de completar y luego una de borrar, el banner muestra solo el texto de borrar', async () => {
    await respond(board);
    await clickCheckbox('Nueva');
    completeRequest('new').flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(banner()?.textContent).toContain(COMPLETE_ERROR);

    await openConfirmation('Comprar leche');
    await click('Borrar');
    deleteRequest('leche').flush(null, { status: 500, statusText: 'Error' });
    await settle();

    expect(page.querySelectorAll('app-error-banner')).toHaveLength(1);
    expect(banner()?.querySelector('.message')?.textContent?.trim()).toBe(
      DELETE_ERROR,
    );
  });

  it('AC-4.14: tras una falla, el borrado se puede reintentar y termina bien', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');
    await click('Borrar');
    deleteRequest('leche').flush(null, { status: 500, statusText: 'Error' });
    await settle();

    await openConfirmation('Comprar leche');
    await click('Borrar');
    await confirmDeletion('leche');

    expect(banner()).toBeNull();
    expect(cardTitles('Pendientes')).toEqual(['Nueva', 'Vieja']);
  });

  it('AC-4.6, AC-4.14: si la falla llega con otra confirmación abierta, esa otra sigue abierta', async () => {
    await respond(board);
    await openConfirmation('Comprar leche');
    await click('Borrar');
    await openConfirmation('Vieja');

    deleteRequest('leche').flush(null, { status: 500, statusText: 'Error' });
    await settle();

    expect(banner()?.textContent).toContain(DELETE_ERROR);
    expect(confirmation().querySelector('.question')?.textContent).toContain(
      '“Vieja”',
    );
    expect(checkbox('Comprar leche')).toBeTruthy();
    expect(document.activeElement).toBe(titleInput());
  });

  it('AC-1.1: al borrar la única Task aparece "No hay tareas todavía"', async () => {
    await respond([leche]);
    await openConfirmation('Comprar leche');
    await click('Borrar');

    await confirmDeletion('leche');

    expect(emptySlot('Pendientes')).toBe(EMPTY_PENDING);
    expect(emptySlot('Completadas')).toBe(EMPTY_COMPLETED);
    expect(counter('Pendientes')).toBe('0');
  });

  it('AC-3.10: al borrar la única pendiente habiendo una completada aparece "Nada pendiente"', async () => {
    await respond([leche, board[3]]);
    await openConfirmation('Comprar leche');
    await click('Borrar');

    await confirmDeletion('leche');

    expect(emptySlot('Pendientes')).toBe(NOTHING_PENDING);
    expect(page.textContent).not.toContain(EMPTY_PENDING);
    expect(cardTitles('Completadas')).toEqual(['Completada antes']);
  });
});
