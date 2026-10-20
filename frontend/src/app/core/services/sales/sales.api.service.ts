import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import { CreateVentaPayload, Venta } from '../../models/venta.model';

@Injectable({
  providedIn: 'root',
})
export class SalesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/sales`;

  getAll(): Observable<Venta[]> {
    return this.http.get<Venta[]>(this.baseUrl);
  }

  create(data: CreateVentaPayload): Observable<Venta> {
    return this.http.post<Venta>(this.baseUrl, data);
  }

  confirmar(id: number): Observable<Venta> {
    return this.http.patch<Venta>(`${this.baseUrl}/${id}/confirmar`, {});
  }

  cancelar(id: number): Observable<Venta> {
    return this.http.patch<Venta>(`${this.baseUrl}/${id}/cancelar`, {});
  }

  entregar(id: number): Observable<Venta> {
    return this.http.patch<Venta>(`${this.baseUrl}/${id}/entregar`, {});
  }
}
