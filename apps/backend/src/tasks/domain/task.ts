export class Task {
  constructor(
    readonly id: string,
    readonly title: string,
    readonly createdAt: Date,
    readonly completedAt: Date | null,
  ) {}

  get completed(): boolean {
    return this.completedAt !== null;
  }
}
