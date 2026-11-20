import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import {
  FindHistorialPreciosParams,
  HistorialPreciosPage,
} from '../../models/historial-precio.model';

@Injectable({
  providedIn: 'root',
})
export class HistorialPreciosApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/historial-precios`;

  getAll(params: FindHistorialPreciosParams = {}): Observable<HistorialPreciosPage> {
    const query: Record<string, string> = {};
    if (params.idProducto) query['idProducto'] = String(params.idProducto);
    if (params.desde) query['desde'] = params.desde;
    if (params.hasta) query['hasta'] = params.hasta;
    if (params.page) query['page'] = String(params.page);
    if (params.limit) query['limit'] = String(params.limit);

    return this.http.get<HistorialPreciosPage>(this.baseUrl, { params: query });
  }
}