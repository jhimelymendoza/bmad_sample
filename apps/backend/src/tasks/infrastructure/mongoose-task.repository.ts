import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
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
    return records.map(toTask);
  }

  async add(title: string): Promise<Task> {
    return toTask(await this.model.create({ title }));
  }

  async findById(id: string): Promise<Task | null> {
    // Un id que no es ObjectId haría lanzar CastError a Mongoose.
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    const record = await this.model.findById(id).exec();
    return record === null ? null : toTask(record);
  }

  async save(task: Task): Promise<void> {
    await this.model
      .updateOne({ _id: task.id }, { $set: { completedAt: task.completedAt } })
      .exec();
  }

  async remove(id: string): Promise<boolean> {
    // Un id que no es ObjectId haría lanzar CastError a Mongoose.
    if (!Types.ObjectId.isValid(id)) {
      return false;
    }
    const { deletedCount } = await this.model.deleteOne({ _id: id }).exec();
    return deletedCount === 1;
  }
}

function toTask(record: TaskRecord & { _id: Types.ObjectId }): Task {
  return new Task(
    record._id.toString(),
    record.title,
    record.createdAt,
    record.completedAt ?? null,
  );
}
