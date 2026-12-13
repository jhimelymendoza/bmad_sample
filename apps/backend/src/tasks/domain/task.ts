import { InvalidTitleError } from './invalid-title.error';

export const TITLE_MAX_LENGTH = 200;

export class Task {
  constructor(
    readonly id: string,
    readonly title: string,
    readonly createdAt: Date,
    readonly completedAt: Date | null,
  ) {}

  /**
   * Valida el `title` de una `Task` nueva (AD-2, INV-1): hace trim y exige de
   * 1 a 200 caracteres. Devuelve el `title` listo para guardar; el `id` y el
   * `createdAt` los fija el repository al guardar.
   */
  static create(rawTitle: unknown): string {
    if (typeof rawTitle !== 'string') {
      throw new InvalidTitleError();
    }
    const title = rawTitle.trim();
    if (title.length < 1 || title.length > TITLE_MAX_LENGTH) {
      throw new InvalidTitleError();
    }
    return title;
  }

  get completed(): boolean {
    return this.completedAt !== null;
  }

  /**
   * Devuelve la `Task` completada en `now`. Si ya está completada devuelve la
   * misma `Task`, con su `completedAt` original.
   */
  complete(now: Date): Task {
    if (this.completed) {
      return this;
    }
    return new Task(this.id, this.title, this.createdAt, now);
  }

  /** Devuelve la `Task` pendiente. Si ya está pendiente devuelve la misma `Task`. */
  reopen(): Task {
    if (!this.completed) {
      return this;
    }
    return new Task(this.id, this.title, this.createdAt, null);
  }
}
