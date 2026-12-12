import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CodeRepoView,
  CodeTaskRecord,
  FocusStatus,
  TaskEventRecord,
  TopicMapPayload,
} from '../models/code-lab.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  getTopicMap(repoId?: string | null): Observable<TopicMapPayload> {
    let params = new HttpParams();
    if (repoId) params = params.set('repoId', repoId);
    return this.http.get<TopicMapPayload>(`${this.base}/code-tasks/topic-map`, { params });
  }

  getCodeRepos(): Observable<CodeRepoView[]> {
    return this.http.get<CodeRepoView[]>(`${this.base}/code-tasks/repos`);
  }

  registerCodeRepo(dto: {
    localPath: string;
    name?: string;
    defaultTags?: string[];
  }): Observable<CodeRepoView> {
    return this.http.post<CodeRepoView>(`${this.base}/code-tasks/repos`, dto);
  }

  unregisterCodeRepo(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/code-tasks/repos/${id}`);
  }

  syncCodeRepo(id: string): Observable<{ syncedTasks: number; updatedResults: number }> {
    return this.http.post<{ syncedTasks: number; updatedResults: number }>(
      `${this.base}/code-tasks/repos/${id}/sync`,
      {},
    );
  }

  runCodeTests(
    repoId: string,
    opts?: { clusterId?: string; filter?: string },
  ): Observable<{ ok: boolean; exitCode: number; output: string; topicMap: TopicMapPayload }> {
    return this.http.post<{ ok: boolean; exitCode: number; output: string; topicMap: TopicMapPayload }>(
      `${this.base}/code-tasks/repos/${repoId}/run`,
      opts ?? {},
    );
  }

  setTaskFocus(taskId: string, focusStatus: FocusStatus): Observable<CodeTaskRecord> {
    return this.http.patch<CodeTaskRecord>(`${this.base}/code-tasks/tasks/${taskId}/focus`, {
      focusStatus,
    });
  }

  getTaskEvents(taskId: string): Observable<TaskEventRecord[]> {
    return this.http.get<TaskEventRecord[]>(`${this.base}/code-tasks/tasks/${taskId}/events`);
  }
}
