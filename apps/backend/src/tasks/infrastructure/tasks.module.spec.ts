import { INestApplication } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { TASK_REPOSITORY } from '../domain/task.repository';
import { InMemoryTaskRepository } from '../testing/in-memory-task.repository';
import { TaskRecord } from './task.schema';
import { TasksModule } from './tasks.module';

describe('TasksModule', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [TasksModule] })
      .useMocker((token) => (token === getConnectionToken() ? {} : undefined))
      .overrideProvider(getModelToken(TaskRecord.name))
      .useValue({})
      .overrideProvider(TASK_REPOSITORY)
      .useValue(new InMemoryTaskRepository())
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0);
  });

  afterEach(async () => {
    await app.close();
  });

  it('AC-1.10: GET /api/tasks sin credenciales responde 200 con [] (sin MongoDB)', async () => {
    const response = await fetch(`${await app.getUrl()}/api/tasks`);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual([]);
  });
});
