import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environments';

export interface BackupFile {
  id: string;
  name: string;
  size: number | string;
  createdTime: string;
}

@Injectable({
  providedIn: 'root',
})
export class BackupsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/backups`;

  listBackups(): Observable<BackupFile[]> {
    return this.http.get<BackupFile[]>(this.baseUrl);
  }

  createBackup(): Observable<{ filename?: string; message?: string }> {
    return this.http.post<{ filename?: string; message?: string }>(this.baseUrl, {});
  }

  restoreBackup(filename: string): Observable<{ message?: string }> {
    return this.http.post<{ message?: string }>(
      `${this.baseUrl}/${encodeURIComponent(filename)}/restore`,
      {},
    );
  }

  downloadBackup(filename: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${encodeURIComponent(filename)}/download`, {
      responseType: 'blob',
    });
  }
}
