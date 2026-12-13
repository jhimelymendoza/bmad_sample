import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { TaskDto } from 'task-contract';

/** Único punto del frontend que llama a HTTP (AD-5). */
@Injectable({ providedIn: 'root' })
export class TaskApi {
  private readonly http = inject(HttpClient);

  list(): Observable<TaskDto[]> {
    return this.http.get<TaskDto[]>('/api/tasks');
  }
}
