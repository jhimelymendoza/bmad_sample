import { Component, OnInit, inject } from '@angular/core';
import { Column } from './column';
import { EmptySlot } from './empty-slot';
import { LoadErrorPanel } from './load-error-panel';
import { SkeletonCard } from './skeleton-card';
import { TaskStore } from './task-store';

@Component({
  imports: [Column, EmptySlot, LoadErrorPanel, SkeletonCard],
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
