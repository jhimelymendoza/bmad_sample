import { Task } from './task';

export const TASK_REPOSITORY = Symbol('TaskRepository');

export interface TaskRepository {
  findAll(): Promise<Task[]>;
}
