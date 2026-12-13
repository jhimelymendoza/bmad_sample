import { Component, input } from '@angular/core';
import type { TaskDto } from 'task-contract';

@Component({
  selector: 'app-task-card',
  template: `<span class="title">{{ task().title }}</span>`,
  styleUrl: './task-card.scss',
})
export class TaskCard {
  readonly task = input.required<TaskDto>();
}
