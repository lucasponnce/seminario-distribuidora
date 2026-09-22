import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import { CondicionIvaProveedor, Proveedor } from '../../models/proveedor.model';

export interface CreateProviderPayload {
  razonSocial: string;
  cuit: string;
  condicionIva: CondicionIvaProveedor;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
}

export type UpdateProviderPayload = Partial<CreateProviderPayload> & { activo?: boolean };

@Injectable({
  providedIn: 'root',
})
export class ProvidersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/providers`;

  getAll(): Observable<Proveedor[]> {
    return this.http.get<Proveedor[]>(this.baseUrl);
  }

  getById(id: number): Observable<Proveedor> {
    return this.http.get<Proveedor>(`${this.baseUrl}/${id}`);
  }

  create(data: CreateProviderPayload): Observable<Proveedor> {
    return this.http.post<Proveedor>(this.baseUrl, data);
  }

  update(id: number, data: UpdateProviderPayload): Observable<Proveedor> {
    return this.http.patch<Proveedor>(`${this.baseUrl}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}