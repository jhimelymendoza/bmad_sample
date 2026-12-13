import { Task } from './task';

export const TASK_REPOSITORY = Symbol('TaskRepository');

export interface TaskRepository {
  findAll(): Promise<Task[]>;
  /** Guarda una `Task` pendiente nueva y la devuelve con su `id` y `createdAt`. */
  add(title: string): Promise<Task>;
}
