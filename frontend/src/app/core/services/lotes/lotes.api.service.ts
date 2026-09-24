import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import { Lote, CreateLotePayload } from '../../models/lote.model';

export interface UpdateLotePayload extends Partial<CreateLotePayload> {
  activo?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class LotesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/lotes`;

  getAll(): Observable<Lote[]> {
    return this.http.get<Lote[]>(this.baseUrl);
  }

  create(data: CreateLotePayload): Observable<Lote> {
    return this.http.post<Lote>(this.baseUrl, data);
  }

  update(id: number, data: UpdateLotePayload): Observable<Lote> {
    return this.http.patch<Lote>(`${this.baseUrl}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}