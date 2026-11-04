import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AlertasStockService } from '../../../core/services/stock/alertas-stock.service';

const STORAGE_KEY = 'bf_stock_banner_dismissed';

@Component({
  selector: 'app-stock-alert-banner',
  standalone: true,
  template: `
    @if (visible()) {
      <div
        role="alert"
        class="flex items-center justify-between gap-4 border-b border-[#ba1a1a]/30 bg-[#ffdad6] px-8 py-3 text-sm text-[#93000a]"
      >
        <div class="flex items-center gap-2">
          <span class="material-symbols-outlined text-base">warning</span>
          <span>
            Hay <strong>{{ alertas.total() }}</strong>
            {{ alertas.total() === 1 ? 'producto' : 'productos' }} con stock mínimo alcanzado.
          </span>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-lg bg-[#ba1a1a] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#93000a]"
            (click)="verAlertas()"
          >
            Ver alertas
          </button>
          <button
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-[#ba1a1a]/10"
            aria-label="Cerrar aviso"
            (click)="cerrar()"
          >
            <span class="material-symbols-outlined text-base">close</span>
          </button>
        </div>
      </div>
    }
  `,
})
export class StockAlertBannerComponent {
  protected readonly alertas = inject(AlertasStockService);
  private readonly router = inject(Router);

  private readonly cerradoConTotal = signal<number | null>(this.leerCierre());

  // Si aparecen más alertas que cuando se cerró, el banner vuelve a mostrarse
  readonly visible = computed(() => {
    const total = this.alertas.total();
    if (!this.alertas.habilitado() || total === 0) return false;
    const cerrado = this.cerradoConTotal();
    return cerrado === null || total > cerrado;
  });

  verAlertas(): void {
    this.router.navigate(['/inventario'], { queryParams: { tab: 'alertas' } });
  }

  cerrar(): void {
    const total = this.alertas.total();
    this.cerradoConTotal.set(total);
    sessionStorage.setItem(STORAGE_KEY, String(total));
  }

  private leerCierre(): number | null {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw === null ? null : Number(raw);
  }
}
