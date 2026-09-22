import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import { Categoria } from '../../models/categoria.model';

export type CreateCategoriaPayload = Pick<Categoria, 'nombre' | 'descripcion'>;
export type UpdateCategoriaPayload = Partial<CreateCategoriaPayload> & { activo?: boolean };

@Injectable({
  providedIn: 'root',
})
export class CategoriesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/categories`;

  getAll(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(this.baseUrl);
  }

  getById(id: number): Observable<Categoria> {
    return this.http.get<Categoria>(`${this.baseUrl}/${id}`);
  }

  create(data: CreateCategoriaPayload): Observable<Categoria> {
    return this.http.post<Categoria>(this.baseUrl, data);
  }

  update(id: number, data: UpdateCategoriaPayload): Observable<Categoria> {
    return this.http.patch<Categoria>(`${this.baseUrl}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}