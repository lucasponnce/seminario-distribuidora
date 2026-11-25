import { Injectable, inject, signal } from '@angular/core';

import { AlertasPollingBase } from '../alertas-polling.base';
import { AlertaStockMinimo } from '../../models/stock.model';
import { StockApiService } from './stock.api.service';

@Injectable({ providedIn: 'root' })
export class AlertasStockService extends AlertasPollingBase {
  private readonly api = inject(StockApiService);

  readonly alertas = signal<AlertaStockMinimo[]>([]);
  readonly total = signal(0);
  readonly sinStock = signal(0);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  refresh(): void {
    if (!this.canFetch()) {
      this.limpiar();
      return;
    }

    this.cargando.set(true);
    this.api.getAlertasStockMinimo().subscribe({
      next: (res) => {
        this.alertas.set(res.items);
        this.total.set(res.total);
        this.sinStock.set(res.sinStock);
        this.error.set(null);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar las alertas de stock.');
        this.cargando.set(false);
      },
    });
  }

  private limpiar(): void {
    this.alertas.set([]);
    this.total.set(0);
    this.sinStock.set(0);
    this.cargando.set(false);
  }
}
