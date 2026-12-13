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
}
