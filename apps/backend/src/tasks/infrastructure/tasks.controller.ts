import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
} from '@nestjs/common';
import type { CreateTaskDto, TaskDto } from 'task-contract';
import { TasksService } from '../application/tasks.service';
import { InvalidTitleError } from '../domain/invalid-title.error';
import { Task } from '../domain/task';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  async list(): Promise<TaskDto[]> {
    return (await this.tasks.list()).map(toTaskDto);
  }

  /** Responde `201`; un `title` inválido o ausente da `400` (AD-2). */
  @Post()
  async create(
    @Body() body?: Partial<Record<keyof CreateTaskDto, unknown>> | null,
  ): Promise<TaskDto> {
    try {
      return toTaskDto(await this.tasks.create(body?.title));
    } catch (error) {
      if (error instanceof InvalidTitleError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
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
