export interface TaskDto {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string; // ISO 8601
  completedAt: string | null; // null si la Task está pendiente
}

export interface CreateTaskDto {
  title: string;
}
