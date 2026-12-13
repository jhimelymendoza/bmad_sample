import { Task } from './task';

export const TASK_REPOSITORY = Symbol('TaskRepository');

export interface TaskRepository {
  findAll(): Promise<Task[]>;
  /** Guarda una `Task` pendiente nueva y la devuelve con su `id` y `createdAt`. */
  add(title: string): Promise<Task>;
  /** Devuelve `null` si no existe una `Task` con ese `id`. */
  findById(id: string): Promise<Task | null>;
  /** Persiste el `completedAt` de una `Task` que ya existe. */
  save(task: Task): Promise<void>;
  /** Borra la `Task`. Devuelve `false` si no había una `Task` con ese `id`. */
  remove(id: string): Promise<boolean>;
}
