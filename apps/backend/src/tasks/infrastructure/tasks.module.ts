import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TasksService } from '../application/tasks.service';
import { TASK_REPOSITORY, TaskRepository } from '../domain/task.repository';
import { MongooseTaskRepository } from './mongoose-task.repository';
import { TaskRecord, TaskSchema } from './task.schema';
import { TasksController } from './tasks.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: TaskRecord.name, schema: TaskSchema }]),
  ],
  controllers: [TasksController],
  providers: [
    { provide: TASK_REPOSITORY, useClass: MongooseTaskRepository },
    {
      provide: TasksService,
      useFactory: (tasks: TaskRepository) => new TasksService(tasks),
      inject: [TASK_REPOSITORY],
    },
  ],
})
export class TasksModule {}
