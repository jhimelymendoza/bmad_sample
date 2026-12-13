import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-slot',
  template: `{{ text() }}`,
  styleUrl: './empty-slot.scss',
})
export class EmptySlot {
  readonly text = input.required<string>();
}
