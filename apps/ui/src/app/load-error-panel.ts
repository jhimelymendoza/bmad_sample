import { Component, output } from '@angular/core';

@Component({
  selector: 'app-load-error-panel',
  template: `
    <p class="message">No se pudo cargar la lista.</p>
    <button type="button" class="retry" (click)="retry.emit()">
      Reintentar
    </button>
  `,
  styleUrl: './load-error-panel.scss',
  host: { role: 'alert' },
})
export class LoadErrorPanel {
  readonly retry = output<void>();
}
