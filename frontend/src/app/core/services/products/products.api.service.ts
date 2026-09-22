import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import { Producto } from '../../models/producto.model';

export interface CreateProductPayload {
  idCategoria: number;
  codigoInterno: string;
  codigoBarras?: string | null;
  descripcion?: string | null;
  unidadMedida?: string | null;
  precioCosto: number;
  precioVenta: number;
  precioVentaMayorista: number;
  stockMinimo: number;
  stockMaximo: number | null;
}

export interface UpdateProductPayload extends Partial<CreateProductPayload> {
  activo?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ProductsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/products`;

  getAll(): Observable<Producto[]> {
    return this.http.get<Producto[]>(this.baseUrl);
  }

  getById(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.baseUrl}/${id}`);
  }

  create(data: CreateProductPayload): Observable<Producto> {
    return this.http.post<Producto>(this.baseUrl, data);
  }

  update(id: number, data: UpdateProductPayload): Observable<Producto> {
    return this.http.patch<Producto>(`${this.baseUrl}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}