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

  const createdAt = new Date('2026-12-01T10:00:00.000Z');
  const completedAt = new Date('2026-12-02T10:00:00.000Z');

  it('AC-3.2: complete(now) devuelve una Task nueva completada en now y no cambia la original', () => {
    const pending = new Task('1', 'Comprar leche', createdAt, null);

    const done = pending.complete(completedAt);

    expect(done).not.toBe(pending);
    expect(done).toEqual(
      new Task('1', 'Comprar leche', createdAt, completedAt),
    );
    expect(done.completed).toBe(true);
    expect(pending.completedAt).toBeNull();
  });

  it('AC-3.15: complete(now) sobre una completada devuelve la misma Task, con el completedAt original', () => {
    const done = new Task('1', 'Comprar leche', createdAt, completedAt);

    const again = done.complete(new Date('2026-12-09T10:00:00.000Z'));

    expect(again).toBe(done);
    expect(again.completedAt).toBe(completedAt);
  });

  it('AC-3.7: reopen() devuelve una Task nueva pendiente y no cambia la original', () => {
    const done = new Task('1', 'Comprar leche', createdAt, completedAt);

    const pending = done.reopen();

    expect(pending).not.toBe(done);
    expect(pending).toEqual(new Task('1', 'Comprar leche', createdAt, null));
    expect(pending.completed).toBe(false);
    expect(done.completedAt).toBe(completedAt);
  });

  it('AC-3.16: reopen() sobre una pendiente devuelve la misma Task', () => {
    const pending = new Task('1', 'Comprar leche', createdAt, null);

    expect(pending.reopen()).toBe(pending);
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
