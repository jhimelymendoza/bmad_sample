import { InvalidTitleError } from './invalid-title.error';
import { Task } from './task';

describe('Task', () => {
  it('AC-1.10: una Task sin completedAt está pendiente', () => {
    const task = new Task(
      '1',
      'Comprar leche',
      new Date('2026-12-01T10:00:00.000Z'),
      null,
    );

    expect(task.completed).toBe(false);
  });

  it('AC-1.10: una Task con completedAt está completada', () => {
    const task = new Task(
      '1',
      'Comprar leche',
      new Date('2026-12-01T10:00:00.000Z'),
      new Date('2026-12-02T10:00:00.000Z'),
    );

    expect(task.completed).toBe(true);
  });

  it('AC-2.8: Task.create devuelve el title con trim', () => {
    expect(Task.create('  Comprar leche  ')).toBe('Comprar leche');
  });

  it('AC-2.8: Task.create acepta un title de 1 carácter y uno de solo dígitos en texto', () => {
    expect(Task.create('a')).toBe('a');
    expect(Task.create('5')).toBe('5');
  });

  it('AC-2.8: Task.create acepta 200 caracteres, también con espacios alrededor', () => {
    const title = 'a'.repeat(200);

    expect(Task.create(title)).toBe(title);
    expect(Task.create(`   ${title}   `)).toBe(title);
  });

  it.each([
    ['vacío', ''],
    ['de solo espacios', '   '],
    ['de 201 caracteres', 'a'.repeat(201)],
  ])(
    'AC-2.16: Task.create rechaza un title %s con InvalidTitleError',
    (_case, title) => {
      expect(() => Task.create(title)).toThrow(InvalidTitleError);
    },
  );

  it.each([
    ['ausente', undefined],
    ['null', null],
    ['numérico', 5],
    ['objeto', { title: 'Comprar leche' }],
  ])(
    'AC-2.28: Task.create rechaza un title %s con InvalidTitleError',
    (_case, title) => {
      expect(() => Task.create(title)).toThrow(InvalidTitleError);
    },
  );
});
