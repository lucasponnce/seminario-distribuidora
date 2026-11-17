import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AlertasStockService } from '../../../core/services/stock/alertas-stock.service';

const STORAGE_KEY = 'bf_stock_popout_dismissed';

@Component({
  selector: 'app-stock-alert-popout',
  standalone: true,
  template: `
    @if (visible()) {
      <div
        role="alert"
        class="w-full rounded-xl border border-[#e2e2e2] bg-white p-4 shadow-2xl"
      >
        <div class="flex items-start gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fee2e2] text-[#dc2626]">
            <span class="material-symbols-outlined text-xl">warning</span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <h4 class="text-sm font-bold text-[#1b1b1b]">Stock mínimo</h4>
              <button
                type="button"
                (click)="cerrar()"
                class="rounded p-1 text-[#7e7576] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                aria-label="Cerrar aviso"
              >
                <span class="material-symbols-outlined text-base leading-none">close</span>
              </button>
            </div>
            <p class="mt-1 text-xs text-[#4c4546]">
              Hay <strong>{{ alertas.total() }}</strong>
              {{ alertas.total() === 1 ? 'producto' : 'productos' }} con stock mínimo alcanzado.
            </p>
            <div class="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                (click)="cerrar()"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-3 py-1.5 text-xs font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
              >
                Descartar
              </button>
              <button
                type="button"
                (click)="verStock()"
                class="rounded-lg bg-[#dc2626] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#b91c1c]"
              >
                Ver en inventario
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class StockAlertPopoutComponent {
  protected readonly alertas = inject(AlertasStockService);
  private readonly router = inject(Router);

  private readonly descartado = signal(sessionStorage.getItem(STORAGE_KEY) === 'true');

  readonly visible = computed(() => {
    return this.alertas.habilitado() && this.alertas.total() > 0 && !this.descartado();
  });

  verStock(): void {
    this.router.navigate(['/inventario'], { queryParams: { tab: 'alertas' } });
    this.cerrar();
  }

  cerrar(): void {
    this.descartado.set(true);
    sessionStorage.setItem(STORAGE_KEY, 'true');
  }
}
