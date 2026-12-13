/** El `title` de una `Task` no es texto o queda fuera de 1 a 200 caracteres (INV-1). */
export class InvalidTitleError extends Error {
  constructor() {
    super('El title debe tener de 1 a 200 caracteres');
    this.name = 'InvalidTitleError';
  }
}
