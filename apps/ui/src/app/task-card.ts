import { Component, inject, input } from '@angular/core';
import type { TaskDto } from 'task-contract';
import { TaskStore } from './task-store';

@Component({
  selector: 'app-task-card',
  template: `
    <input
      type="checkbox"
      class="checkbox"
      [checked]="task().completed"
      [attr.aria-label]="checkboxLabel()"
      (click)="toggle($event)"
    />
    <span class="title">{{ task().title }}</span>
  `,
  styleUrl: './task-card.scss',
  host: { '[class.done]': 'task().completed' },
})
export class TaskCard {
  private readonly store = inject(TaskStore);

  readonly task = input.required<TaskDto>();

  protected checkboxLabel(): string {
    const { completed, title } = this.task();
    return `${completed ? 'Reabrir' : 'Completar'}: ${title}`;
  }

  /**
   * Sin actualización optimista (AD-4): `preventDefault()` evita que el
   * navegador cambie la marca; la marca sale de `task().completed` y cambia
   * cuando el `TaskStore` reemplaza la `Task`. El checkbox no se deshabilita
   * mientras espera, para no perder el foco del teclado; el `TaskStore`
   * ignora otro click sobre la misma `Task`.
   */
  protected toggle(event: Event): void {
    event.preventDefault();
    const { completed, id } = this.task();
    if (completed) {
      void this.store.reopen(id);
    } else {
      void this.store.complete(id);
    }
  }
}
