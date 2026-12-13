import { Controller, Get } from '@nestjs/common';
import type { TaskDto } from 'task-contract';
import { TasksService } from '../application/tasks.service';
import { Task } from '../domain/task';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  async list(): Promise<TaskDto[]> {
    return (await this.tasks.list()).map(toTaskDto);
  }
}

function toTaskDto(task: Task): TaskDto {
  return {
    id: task.id,
    title: task.title,
    completed: task.completed,
    createdAt: task.createdAt.toISOString(),
    completedAt: task.completedAt?.toISOString() ?? null,
  };
}
