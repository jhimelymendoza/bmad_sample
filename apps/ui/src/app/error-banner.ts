import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-banner',
  template: `
    <span class="message">{{ message() }}</span>
    <button
      type="button"
      class="close"
      aria-label="Cerrar"
      (mousedown)="$event.preventDefault()"
      (click)="dismiss.emit()"
    >
      ×
    </button>
  `,
  styleUrl: './error-banner.scss',
  host: { role: 'alert' },
})
export class ErrorBanner {
  readonly message = input.required<string>();
  readonly dismiss = output<void>();
}
