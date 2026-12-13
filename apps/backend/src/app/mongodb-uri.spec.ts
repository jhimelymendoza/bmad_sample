import { mongodbUri } from './mongodb-uri';

describe('mongodbUri', () => {
  it('Data schema: sin MONGODB_URI usa mongodb://localhost:27017/todo_app', () => {
    expect(mongodbUri({})).toBe('mongodb://localhost:27017/todo_app');
  });

  it('Data schema: con MONGODB_URI vacía usa el default', () => {
    expect(mongodbUri({ MONGODB_URI: '' })).toBe(
      'mongodb://localhost:27017/todo_app',
    );
  });

  it('Data schema: con MONGODB_URI usa ese valor', () => {
    expect(
      mongodbUri({ MONGODB_URI: 'mongodb://localhost:27017/todo_app_test' }),
    ).toBe('mongodb://localhost:27017/todo_app_test');
  });
});
