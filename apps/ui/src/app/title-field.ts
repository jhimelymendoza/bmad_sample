import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TaskStore } from './task-store';

const TITLE_MAX_LENGTH = 200;
/** Desde esta cantidad de caracteres el character counter pasa a `danger`. */
const COUNTER_ALERT_FROM = 180;

@Component({
  selector: 'app-title-field',
  template: `
    <input
      #field
      class="field"
      type="text"
      autocomplete="off"
      aria-label="Título de la tarea"
      placeholder="¿Qué hay que hacer?"
      [attr.maxlength]="maxLength"
      [value]="text()"
      (input)="text.set(field.value)"
      (keydown.enter)="submit()"
    />
    <div class="meta">
      <span class="help">Enter para agregar</span>
      <span class="counter" [class.near-limit]="nearLimit()"
        >{{ text().length }}/{{ maxLength }}</span
      >
    </div>
  `,
  styleUrl: './title-field.scss',
})
export class TitleField implements AfterViewInit {
  private readonly store = inject(TaskStore);
  private readonly field =
    viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected readonly maxLength = TITLE_MAX_LENGTH;
  /** Texto del campo: estado visual local (AD-5). */
  protected readonly text = signal('');

  protected nearLimit(): boolean {
    return this.text().length >= COUNTER_ALERT_FROM;
  }

  /** Toma el foco cada vez que aparece: al abrir la página y tras "Reintentar". */
  ngAfterViewInit(): void {
    this.focus();
  }

  /** Lleva el foco al campo; lo usa `App` al cerrar una delete confirmation. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  protected async submit(): Promise<void> {
    const submitted = this.text();
    const created = await this.store.create(submitted);
    // El campo se limpia solo si el backend guardó la Task (REQ-10, REQ-25),
    // y sin pisar lo que el usuario haya escrito mientras esperaba.
    if (created && this.text() === submitted) {
      this.text.set('');
    }
  }
}
