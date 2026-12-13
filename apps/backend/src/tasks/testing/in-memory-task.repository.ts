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

  async findById(id: string): Promise<Task | null> {
    return this.tasks.find((task) => task.id === id) ?? null;
  }

  async save(task: Task): Promise<void> {
    const index = this.tasks.findIndex((stored) => stored.id === task.id);
    if (index !== -1) {
      this.tasks[index] = task;
    }
  }

  async remove(id: string): Promise<boolean> {
    const index = this.tasks.findIndex((stored) => stored.id === id);
    if (index === -1) {
      return false;
    }
    this.tasks.splice(index, 1);
    return true;
  }
}
