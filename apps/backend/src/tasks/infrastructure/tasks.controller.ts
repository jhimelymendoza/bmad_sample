import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import type { CreateTaskDto, TaskDto } from 'task-contract';
import { TasksService } from '../application/tasks.service';
import { InvalidTitleError } from '../domain/invalid-title.error';
import { Task } from '../domain/task';
import { TaskNotFoundError } from '../domain/task-not-found.error';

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

  /** Responde `200`; un `:id` que no existe o con formato inválido da `404`. */
  @Post(':id/complete')
  @HttpCode(200)
  complete(@Param('id') id: string): Promise<TaskDto> {
    return found(this.tasks.complete(id));
  }

  /** Responde `200`; un `:id` que no existe o con formato inválido da `404`. */
  @Post(':id/reopen')
  @HttpCode(200)
  reopen(@Param('id') id: string): Promise<TaskDto> {
    return found(this.tasks.reopen(id));
  }

  /** Responde `204` sin body; un `:id` que no existe o con formato inválido da `404`. */
  @Delete(':id')
  @HttpCode(204)
  async delete(@Param('id') id: string): Promise<void> {
    await orNotFound(this.tasks.delete(id));
  }
}

/** Arma el `TaskDto` y traduce `TaskNotFoundError` a `404`. */
async function found(action: Promise<Task>): Promise<TaskDto> {
  return toTaskDto(await orNotFound(action));
}

/** Traduce `TaskNotFoundError` a `404`. */
async function orNotFound<T>(action: Promise<T>): Promise<T> {
  try {
    return await action;
  } catch (error) {
    if (error instanceof TaskNotFoundError) {
      throw new NotFoundException(error.message);
    }
    throw error;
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
