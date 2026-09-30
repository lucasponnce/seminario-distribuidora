import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import { Compra, CreateCompraPayload } from '../../models/compra.model';

@Injectable({
  providedIn: 'root',
})
export class PurchasesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/purchases`;

  getAll(): Observable<Compra[]> {
    return this.http.get<Compra[]>(this.baseUrl);
  }

  getById(id: number): Observable<Compra> {
    return this.http.get<Compra>(`${this.baseUrl}/${id}`);
  }

  create(data: CreateCompraPayload): Observable<Compra> {
    return this.http.post<Compra>(this.baseUrl, data);
  }

  confirmar(id: number): Observable<Compra> {
    return this.http.patch<Compra>(`${this.baseUrl}/${id}/confirmar`, {});
  }

  cancelar(id: number): Observable<Compra> {
    return this.http.patch<Compra>(`${this.baseUrl}/${id}/cancelar`, {});
  }
}