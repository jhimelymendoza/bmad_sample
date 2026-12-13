import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Task } from '../domain/task';
import { TaskRepository } from '../domain/task.repository';
import { TaskRecord } from './task.schema';

@Injectable()
export class MongooseTaskRepository implements TaskRepository {
  constructor(
    @InjectModel(TaskRecord.name) private readonly model: Model<TaskRecord>,
  ) {}

  async findAll(): Promise<Task[]> {
    const records = await this.model.find().exec();
    return records.map(
      (record) =>
        new Task(
          record._id.toString(),
          record.title,
          record.createdAt,
          record.completedAt ?? null,
        ),
    );
  }
}
