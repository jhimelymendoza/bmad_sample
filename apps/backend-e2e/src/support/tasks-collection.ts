import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const script = join(__dirname, 'tasks-collection.cjs');

export interface SeedTask {
  title: string;
  createdAt: string;
  completedAt: string | null;
}

/** Vacía la collection `tasks` de `todo_app_test`. */
export function clearTasks(): void {
  execFileSync(process.execPath, [script, 'clear'], { stdio: 'pipe' });
}

/** Inserta documents en `tasks` de `todo_app_test` y devuelve sus ids. */
export function insertTasks(tasks: SeedTask[]): string[] {
  const out = execFileSync(
    process.execPath,
    [script, 'insert', JSON.stringify(tasks)],
    { stdio: 'pipe' },
  );
  return JSON.parse(out.toString());
}

/** Cuenta los documents de `tasks` de `todo_app_test`. */
export function countTasks(): number {
  const out = execFileSync(process.execPath, [script, 'count'], {
    stdio: 'pipe',
  });
  return Number(out.toString());
}
