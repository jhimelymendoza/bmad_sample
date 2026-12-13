import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TasksModule } from '../tasks/infrastructure/tasks.module';
import { mongodbUri } from './mongodb-uri';

@Module({
  imports: [MongooseModule.forRoot(mongodbUri()), TasksModule],
})
export class AppModule {}
