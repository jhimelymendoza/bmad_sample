import { Task } from '../domain/task';
import { TaskRepository } from '../domain/task.repository';

export class TasksService {
  constructor(private readonly tasks: TaskRepository) {}

  list(): Promise<Task[]> {
    return this.tasks.findAll();
  }
}
