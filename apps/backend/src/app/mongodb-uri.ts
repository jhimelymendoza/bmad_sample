export const DEFAULT_MONGODB_URI = 'mongodb://localhost:27017/todo_app';

export function mongodbUri(
  env: Record<string, string | undefined> = process.env,
): string {
  return env['MONGODB_URI'] || DEFAULT_MONGODB_URI;
}
