import { Component, input } from '@angular/core';

@Component({
  selector: 'app-column',
  template: `
    <h2 class="column-title">
      <span class="column-name">{{ name() }}</span>
      <span class="column-count">{{ count() }}</span>
    </h2>
    <div class="column-body"><ng-content /></div>
  `,
  styleUrl: './column.scss',
})
export class Column {
  readonly name = input.required<string>();
  /** `null` durante la carga: el contador queda vacío. */
  readonly count = input<number | null>(null);
}
