import { TasksModule } from '../tasks/infrastructure/tasks.module';
import { AppModule } from './app.module';

describe('AppModule', () => {
  it('AC-1.10: importa TasksModule y no declara providers propios', () => {
    expect(Reflect.getMetadata('imports', AppModule)).toContain(TasksModule);
    expect(Reflect.getMetadata('providers', AppModule) ?? []).toEqual([]);
  });
});
