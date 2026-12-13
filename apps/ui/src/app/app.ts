import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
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
  // Escape se escucha en el documento: cancela aunque el foco haya salido de
  // la tarjeta.
  host: { '(document:keydown.escape)': 'cancelOpenConfirmation()' },
})
export class App implements OnInit {
  protected readonly store = inject(TaskStore);
  private readonly titleField = viewChild.required(TitleField);

  /**
   * Id de la tarjeta en delete confirmation, o `null`. Estado visual local
   * (AD-5); un solo valor: abrir otra confirmación cierra la anterior.
   */
  protected readonly confirmingId = signal<string | null>(null);

  ngOnInit(): void {
    this.store.load();
  }

  protected openConfirmation(id: string): void {
    this.confirmingId.set(id);
  }

  /** "Cancelar". Se ignora mientras el `DELETE` de esa tarjeta no responde. */
  protected cancelConfirmation(id: string): void {
    if (this.store.isDeleting(id)) {
      return;
    }
    this.closeConfirmation(id);
  }

  /** Escape. Sin confirmación abierta no hace nada. */
  protected cancelOpenConfirmation(): void {
    const id = this.confirmingId();
    if (id !== null) {
      this.cancelConfirmation(id);
    }
  }

  /**
   * "Borrar". `App`, y no la tarjeta, llama al `TaskStore`: con el `204` la
   * tarjeta se destruye y `App` sigue ahí para cerrar la confirmación y mover
   * el foco. Tras una falla hace lo mismo: la tarjeta vuelve a su contenido.
   * Otro "Borrar" con el `DELETE` sin responder se ignora.
   */
  protected async confirmDelete(id: string): Promise<void> {
    if (this.store.isDeleting(id)) {
      return;
    }
    await this.store.delete(id);
    this.closeConfirmation(id);
  }

  /** Cierra la confirmación de esa tarjeta y lleva el foco al title field. */
  private closeConfirmation(id: string): void {
    // Si mientras tanto se abrió la confirmación de otra tarjeta, esa sigue.
    if (this.confirmingId() === id) {
      this.confirmingId.set(null);
    }
    this.titleField().focus();
  }
}
