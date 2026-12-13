/** No existe una `Task` con ese `id`. */
export class TaskNotFoundError extends Error {
  constructor() {
    super('La Task no existe');
    this.name = 'TaskNotFoundError';
  }
}
