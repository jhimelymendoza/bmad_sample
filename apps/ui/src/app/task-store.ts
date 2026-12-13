import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { TaskDto } from 'task-contract';
import { TaskApi } from './task-api';

export type LoadStatus = 'loading' | 'ready' | 'loadError';

export const CREATE_ERROR = 'No se pudo agregar la tarea. Probá de nuevo.';

/** Único dueño de la lista y de los estados de carga y de error (AD-5). */
@Injectable({ providedIn: 'root' })
export class TaskStore {
  private readonly api = inject(TaskApi);

  private readonly _status = signal<LoadStatus>('loading');
  private readonly _tasks = signal<TaskDto[]>([]);

  private readonly _creating = signal(false);
  private readonly _actionError = signal<string | null>(null);

  readonly status = this._status.asReadonly();
  readonly tasks = this._tasks.asReadonly();
  /** `true` mientras un `POST /api/tasks` espera respuesta. */
  readonly creating = this._creating.asReadonly();
  /** Mensaje de la última falla de acción, o `null` si no hay banner. */
  readonly actionError = this._actionError.asReadonly();

  /** Pendientes, de la más nueva a la más vieja por fecha de creación. */
  readonly pending = computed(() =>
    this._tasks()
      .filter((task) => !task.completed)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );

  /** Completadas, de la completada más recientemente a la más antigua. */
  readonly completed = computed(() =>
    this._tasks()
      .filter((task) => task.completed)
      .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
  );

  load(): void {
    this._status.set('loading');
    this.api.list().subscribe({
      next: (tasks) => {
        this._tasks.set(tasks);
        this._status.set('ready');
      },
      // Toda respuesta que no es 2xx y todo error de red es una falla de
      // carga. El body del error no se lee.
      error: () => this._status.set('loadError'),
    });
  }

  retry(): void {
    this.load();
  }

  /**
   * Crea una `Task` con el `title` ya con trim. Devuelve `true` solo si el
   * backend la guardó (AD-4): la lista cambia con el `TaskDto` de la
   * respuesta, sin volver a pedir `GET /api/tasks`.
   *
   * No hace nada, y devuelve `false`, si el `title` queda vacío, si la lista
   * no terminó de cargar o si ya hay una creación en curso.
   */
  async create(rawTitle: string): Promise<boolean> {
    const title = rawTitle.trim();
    if (title === '' || this._status() !== 'ready' || this._creating()) {
      return false;
    }
    this._creating.set(true);
    try {
      const created = await firstValueFrom(this.api.create(title));
      this._tasks.update((tasks) => [...tasks, created]);
      this._actionError.set(null);
      return true;
    } catch {
      // Toda respuesta que no es 2xx y todo error de red es una falla de
      // acción. El body del error no se lee.
      this._actionError.set(CREATE_ERROR);
      return false;
    } finally {
      this._creating.set(false);
    }
  }

  dismissError(): void {
    this._actionError.set(null);
  }
}
