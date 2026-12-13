import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { CreateTaskDto, TaskDto } from 'task-contract';

/** Único punto del frontend que llama a HTTP (AD-5). */
@Injectable({ providedIn: 'root' })
export class TaskApi {
  private readonly http = inject(HttpClient);

  list(): Observable<TaskDto[]> {
    return this.http.get<TaskDto[]>('/api/tasks');
  }

  create(title: string): Observable<TaskDto> {
    const body: CreateTaskDto = { title };
    return this.http.post<TaskDto>('/api/tasks', body);
  }

  complete(id: string): Observable<TaskDto> {
    return this.http.post<TaskDto>(`/api/tasks/${id}/complete`, null);
  }

  reopen(id: string): Observable<TaskDto> {
    return this.http.post<TaskDto>(`/api/tasks/${id}/reopen`, null);
  }

  /** `204` sin body. */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`/api/tasks/${id}`);
  }
}
