import { Task } from '../domain/task';
import { TaskRepository } from '../domain/task.repository';

export class TasksService {
  constructor(private readonly tasks: TaskRepository) {}

  list(): Promise<Task[]> {
    return this.tasks.findAll();
  }

  /** Lanza `InvalidTitleError` si el `title` no es válido; en ese caso no guarda nada. */
  async create(rawTitle: unknown): Promise<Task> {
    return this.tasks.add(Task.create(rawTitle));
  }
}
