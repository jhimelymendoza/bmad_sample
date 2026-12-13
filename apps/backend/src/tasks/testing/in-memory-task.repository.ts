import { Task } from '../domain/task';
import { TaskRepository } from '../domain/task.repository';

/** `TaskRepository` falso para los unit tests: guarda las `Task` en memoria. */
export class InMemoryTaskRepository implements TaskRepository {
  private readonly tasks: Task[];
  private nextId = 1;

  constructor(tasks: Task[] = []) {
    this.tasks = [...tasks];
  }

  async findAll(): Promise<Task[]> {
    return [...this.tasks];
  }

  async add(title: string): Promise<Task> {
    const task = new Task(`new-${this.nextId++}`, title, new Date(), null);
    this.tasks.push(task);
    return task;
  }
}
