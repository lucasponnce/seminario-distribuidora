import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import {
  CreateDevolucionPayload,
  Devolucion,
  FindDevolucionesFiltros,
  ReviewDevolucionPayload,
  UpdateDevolucionPayload,
} from '../../models/devolucion.model';

@Injectable({
  providedIn: 'root',
})
export class ReturnsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/returns`;

  getAll(filtros?: FindDevolucionesFiltros): Observable<Devolucion[]> {
    let params = new HttpParams();
    if (filtros?.estado) params = params.set('estado', filtros.estado);
    if (filtros?.idVenta) params = params.set('idVenta', String(filtros.idVenta));

    return this.http.get<Devolucion[]>(this.baseUrl, { params });
  }

  getOne(id: number): Observable<Devolucion> {
    return this.http.get<Devolucion>(`${this.baseUrl}/${id}`);
  }

  create(data: CreateDevolucionPayload): Observable<Devolucion> {
    return this.http.post<Devolucion>(this.baseUrl, data);
  }

  update(id: number, data: UpdateDevolucionPayload): Observable<Devolucion> {
    return this.http.patch<Devolucion>(`${this.baseUrl}/${id}`, data);
  }

  revisar(id: number, data: ReviewDevolucionPayload): Observable<Devolucion> {
    return this.http.patch<Devolucion>(`${this.baseUrl}/${id}/revision`, data);
  }
}
