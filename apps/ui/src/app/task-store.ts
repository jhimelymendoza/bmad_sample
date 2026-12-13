import { Injectable, computed, inject, signal } from '@angular/core';
import type { TaskDto } from 'task-contract';
import { TaskApi } from './task-api';

export type LoadStatus = 'loading' | 'ready' | 'loadError';

/** Único dueño de la lista y del estado de carga (AD-5). */
@Injectable({ providedIn: 'root' })
export class TaskStore {
  private readonly api = inject(TaskApi);

  private readonly _status = signal<LoadStatus>('loading');
  private readonly _tasks = signal<TaskDto[]>([]);

  readonly status = this._status.asReadonly();
  readonly tasks = this._tasks.asReadonly();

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
}
