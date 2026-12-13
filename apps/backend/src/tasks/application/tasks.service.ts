import { Task } from '../domain/task';
import { TaskNotFoundError } from '../domain/task-not-found.error';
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

  /**
   * Completa la `Task` con la fecha actual. Si ya estaba completada la
   * devuelve sin cambios. Lanza `TaskNotFoundError` si no existe.
   */
  complete(id: string): Promise<Task> {
    return this.change(id, (task) => task.complete(new Date()));
  }

  /**
   * Reabre la `Task`. Si ya estaba pendiente la devuelve sin cambios. Lanza
   * `TaskNotFoundError` si no existe.
   */
  reopen(id: string): Promise<Task> {
    return this.change(id, (task) => task.reopen());
  }

  /** Borra la `Task` para siempre. Lanza `TaskNotFoundError` si no existe. */
  async delete(id: string): Promise<void> {
    if (!(await this.tasks.remove(id))) {
      throw new TaskNotFoundError();
    }
  }

  /** Busca la `Task`, le aplica la regla y la guarda solo si cambió. */
  private async change(id: string, rule: (task: Task) => Task): Promise<Task> {
    const task = await this.tasks.findById(id);
    if (task === null) {
      throw new TaskNotFoundError();
    }
    const changed = rule(task);
    if (changed !== task) {
      await this.tasks.save(changed);
    }
    return changed;
  }
}
