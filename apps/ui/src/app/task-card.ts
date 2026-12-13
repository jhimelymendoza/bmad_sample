import {
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import type { TaskDto } from 'task-contract';
import { TaskStore } from './task-store';

@Component({
  selector: 'app-task-card',
  template: `
    @if (confirming()) {
      <div class="confirmation">
        <p class="question">
          ¿Borrar “{{ task().title }}”? Es permanente, no se puede deshacer.
        </p>
        <div class="actions">
          <button
            type="button"
            class="button button-danger"
            (click)="confirmDelete.emit()"
          >
            Borrar
          </button>
          <button
            #cancel
            type="button"
            class="button"
            (click)="cancelDelete.emit()"
          >
            Cancelar
          </button>
        </div>
      </div>
    } @else {
      <label class="checkbox-zone">
        <input
          type="checkbox"
          class="checkbox"
          [checked]="task().completed"
          [attr.aria-label]="checkboxLabel()"
          (click)="toggle($event)"
        />
      </label>
      <span class="title">{{ task().title }}</span>
      <button
        type="button"
        class="delete"
        aria-label="Borrar tarea"
        (click)="requestDelete.emit()"
      ></button>
    }
  `,
  styleUrl: './task-card.scss',
  host: { '[class.done]': 'task().completed' },
})
export class TaskCard {
  private readonly store = inject(TaskStore);
  private readonly cancel = viewChild<ElementRef<HTMLButtonElement>>('cancel');

  readonly task = input.required<TaskDto>();
  /**
   * `true` si esta tarjeta muestra la delete confirmation en lugar de su
   * contenido. Lo decide `App`, que deja una sola tarjeta a la vez.
   */
  readonly confirming = input(false);

  /** Click en el delete button. */
  readonly requestDelete = output<void>();
  /** Click en "Borrar". */
  readonly confirmDelete = output<void>();
  /** Click en "Cancelar". */
  readonly cancelDelete = output<void>();

  constructor() {
    // Al abrirse la delete confirmation, el foco va a "Cancelar".
    effect(() => this.cancel()?.nativeElement.focus());
  }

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
