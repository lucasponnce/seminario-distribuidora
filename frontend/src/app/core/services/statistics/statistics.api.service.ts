import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';

export interface TopProductStatistic {
  idProducto: number;
  codigoInterno: string | null;
  descripcion: string;
  unidadesVendidas: number;
  montoTotal: number | string;
}

export interface BillingStatisticDay {
  fecha: string;
  cantidadVentas: number;
  totalFacturado: number | string;
}

export interface BillingStatistic {
  totalGeneral: number | string;
  cantidadVentas: number;
  detallePorDia: BillingStatisticDay[];
}

export interface TopClientStatistic {
  posicion: number;
  idCliente: number;
  razonSocial: string;
  cuit: string | null;
  cantidadCompras: number;
  totalFacturado: number | string;
}

export interface StatisticsFilter {
  desde?: string;
  hasta?: string;
  limit?: number;
}

@Injectable({
  providedIn: 'root',
})
export class StatisticsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/statistics`;

  getTopProducts(filter?: StatisticsFilter): Observable<TopProductStatistic[]> {
    const params = this.buildParams(filter);
    return this.http.get<TopProductStatistic[]>(`${this.baseUrl}/top-products`, { params });
  }

  getBilling(filter?: Omit<StatisticsFilter, 'limit'>): Observable<BillingStatistic> {
    const params = this.buildParams(filter);
    return this.http.get<BillingStatistic>(`${this.baseUrl}/billing`, { params });
  }

  getTopClients(filter?: StatisticsFilter): Observable<TopClientStatistic[]> {
    const params = this.buildParams(filter);
    return this.http.get<TopClientStatistic[]>(`${this.baseUrl}/top-clients`, { params });
  }

  private buildParams(filter?: StatisticsFilter): HttpParams {
    let params = new HttpParams();
    if (!filter) return params;

    if (filter.desde) params = params.set('desde', filter.desde);
    if (filter.hasta) params = params.set('hasta', filter.hasta);
    if (filter.limit !== undefined) params = params.set('limit', filter.limit.toString());
    return params;
  }
}
