import { Component, OnInit, inject } from '@angular/core';
import { Column } from './column';
import { EmptySlot } from './empty-slot';
import { ErrorBanner } from './error-banner';
import { LoadErrorPanel } from './load-error-panel';
import { SkeletonCard } from './skeleton-card';
import { TaskCard } from './task-card';
import { TaskStore } from './task-store';
import { TitleField } from './title-field';

@Component({
  imports: [
    Column,
    EmptySlot,
    ErrorBanner,
    LoadErrorPanel,
    SkeletonCard,
    TaskCard,
    TitleField,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected readonly store = inject(TaskStore);

  ngOnInit(): void {
    this.store.load();
  }
}
