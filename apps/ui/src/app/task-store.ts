import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import type { TaskDto } from 'task-contract';
import { TaskApi } from './task-api';

export type LoadStatus = 'loading' | 'ready' | 'loadError';

export const CREATE_ERROR = 'No se pudo agregar la tarea. Probá de nuevo.';
export const COMPLETE_ERROR = 'No se pudo completar la tarea. Probá de nuevo.';
export const REOPEN_ERROR = 'No se pudo reabrir la tarea. Probá de nuevo.';
export const DELETE_ERROR = 'No se pudo borrar la tarea. Probá de nuevo.';

/** Único dueño de la lista y de los estados de carga y de error (AD-5). */
@Injectable({ providedIn: 'root' })
export class TaskStore {
  private readonly api = inject(TaskApi);

  private readonly _status = signal<LoadStatus>('loading');
  private readonly _tasks = signal<TaskDto[]>([]);

  private readonly _creating = signal(false);
  private readonly _actionError = signal<string | null>(null);
  /** Ids de las `Task` con un completar o reabrir sin responder. */
  private readonly inProgress = new Set<string>();
  /**
   * Ids de las `Task` con un borrado sin responder. Va aparte de
   * `inProgress`: un completar sin responder no frena un "Borrar".
   */
  private readonly deleting = new Set<string>();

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

  /**
   * Completa una `Task`. La tarjeta cambia de columna solo cuando el backend
   * responde `2xx` (AD-4), con el `TaskDto` de la respuesta y sin volver a
   * pedir `GET /api/tasks`. No hace nada si esa `Task` ya tiene un completar o
   * un reabrir en curso.
   */
  complete(id: string): Promise<void> {
    return this.replace(id, () => this.api.complete(id), COMPLETE_ERROR);
  }

  /** Reabre una `Task`, con las mismas reglas que `complete()`. */
  reopen(id: string): Promise<void> {
    return this.replace(id, () => this.api.reopen(id), REOPEN_ERROR);
  }

  private async replace(
    id: string,
    request: () => Observable<TaskDto>,
    errorMessage: string,
  ): Promise<void> {
    if (this.inProgress.has(id)) {
      return;
    }
    this.inProgress.add(id);
    try {
      const updated = await firstValueFrom(request());
      this._tasks.update((tasks) =>
        tasks.map((task) => (task.id === id ? updated : task)),
      );
      this._actionError.set(null);
    } catch {
      // Toda respuesta que no es 2xx y todo error de red es una falla de
      // acción. El body del error no se lee.
      this._actionError.set(errorMessage);
    } finally {
      this.inProgress.delete(id);
    }
  }

  /**
   * Borra una `Task`. Devuelve `true` solo si el backend confirmó (AD-4): la
   * `Task` sale de la lista con la respuesta `2xx`, sin volver a pedir
   * `GET /api/tasks`. Ante una falla la lista queda igual.
   *
   * No hace nada, y devuelve `false`, si esa `Task` ya tiene un borrado en
   * curso.
   */
  async delete(id: string): Promise<boolean> {
    if (this.deleting.has(id)) {
      return false;
    }
    this.deleting.add(id);
    try {
      await firstValueFrom(this.api.delete(id));
      this._tasks.update((tasks) => tasks.filter((task) => task.id !== id));
      this._actionError.set(null);
      return true;
    } catch {
      // Toda respuesta que no es 2xx y todo error de red es una falla de
      // acción. El body del error no se lee.
      this._actionError.set(DELETE_ERROR);
      return false;
    } finally {
      this.deleting.delete(id);
    }
  }

  /** `true` mientras el `DELETE` de esa `Task` espera respuesta. */
  isDeleting(id: string): boolean {
    return this.deleting.has(id);
  }

  dismissError(): void {
    this._actionError.set(null);
  }
}
