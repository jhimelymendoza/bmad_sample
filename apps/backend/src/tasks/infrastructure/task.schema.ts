import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'tasks', timestamps: true, autoCreate: false })
export class TaskRecord {
  @Prop({ type: String, required: true })
  title!: string;

  @Prop({ type: Date, default: null })
  completedAt!: Date | null;

  // Los mantiene la opción `timestamps`.
  createdAt!: Date;
  updatedAt!: Date;
}

export const TaskSchema = SchemaFactory.createForClass(TaskRecord);
