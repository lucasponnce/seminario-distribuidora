import { Injectable, computed, inject, signal } from '@angular/core';

import { AuthService } from '../../auth/auth.service';
import { AlertaStockMinimo } from '../../models/stock.model';
import { StockApiService } from './stock.api.service';

const POLLING_MS = 60_000;

/**
 * Fuente única de verdad de las alertas de stock mínimo (RF-26 / CU-38).
 * La consumen la campana del header, el banner global y el Inventario.
 */
@Injectable({ providedIn: 'root' })
export class AlertasStockService {
  private readonly api = inject(StockApiService);
  private readonly auth = inject(AuthService);

  readonly alertas = signal<AlertaStockMinimo[]>([]);
  readonly total = signal(0);
  readonly sinStock = signal(0);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  /** Sólo administrador y encargado de stock pueden consultar las alertas */
  readonly habilitado = computed(() => {
    const rol = this.auth.user()?.role;
    return rol === 'administrador' || rol === 'encargado_stock';
  });

  private timer?: ReturnType<typeof setInterval>;
  private readonly onFocus = () => this.refresh();

  refresh(): void {
    if (!this.habilitado() || !this.auth.isAuthenticated()) {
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

  iniciarPolling(): void {
    this.detenerPolling();
    this.refresh();
    this.timer = setInterval(() => this.refresh(), POLLING_MS);
    window.addEventListener('focus', this.onFocus);
  }

  detenerPolling(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
    window.removeEventListener('focus', this.onFocus);
  }

  private limpiar(): void {
    this.alertas.set([]);
    this.total.set(0);
    this.sinStock.set(0);
    this.cargando.set(false);
  }
}
