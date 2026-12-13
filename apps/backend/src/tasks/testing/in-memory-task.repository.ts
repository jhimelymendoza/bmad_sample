import { Task } from '../domain/task';
import { TaskRepository } from '../domain/task.repository';

/** `TaskRepository` falso para los unit tests: guarda las `Task` en memoria. */
export class InMemoryTaskRepository implements TaskRepository {
  constructor(private readonly tasks: Task[] = []) {}

  async findAll(): Promise<Task[]> {
    return [...this.tasks];
  }
}
