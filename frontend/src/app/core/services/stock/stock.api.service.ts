import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';
import {
  AlertasStockMinimoResponse,
  CreateAjusteStockPayload,
  FindMovimientosParams,
  MovimientoStock,
  MovimientosPage,
} from '../../models/stock.model';

@Injectable({
  providedIn: 'root',
})
export class StockApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/stock`;

  // RF-25 / CU-40: historial de movimientos (admin y encargado de stock)
  getMovimientos(params: FindMovimientosParams = {}): Observable<MovimientosPage> {
    const query: Record<string, string> = {};
    if (params.idProducto) query['idProducto'] = String(params.idProducto);
    if (params.tipo) query['tipo'] = params.tipo;
    if (params.desde) query['desde'] = params.desde;
    if (params.hasta) query['hasta'] = params.hasta;
    if (params.page) query['page'] = String(params.page);
    if (params.limit) query['limit'] = String(params.limit);

    return this.http.get<MovimientosPage>(`${this.baseUrl}/movimientos`, {
      params: query,
    });
  }

  // RF-24 / CU-37: ajuste de stock (sólo encargado de stock)
  ajustar(payload: CreateAjusteStockPayload): Observable<MovimientoStock> {
    return this.http.post<MovimientoStock>(`${this.baseUrl}/ajustes`, payload);
  }

  // RF-26 / CU-38: alertas de stock mínimo (admin y encargado de stock)
  getAlertasStockMinimo(): Observable<AlertasStockMinimoResponse> {
    return this.http.get<AlertasStockMinimoResponse>(
      `${this.baseUrl}/alertas/stock-minimo`,
    );
  }
}
