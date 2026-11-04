import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="mb-8 flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Panel principal</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Resumen operativo.</p>
        </div>
      </div>

      @if (alertas.habilitado()) {
        <!-- RF-26 / CU-38: resumen de alertas de stock mínimo -->
        <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
          <div class="mb-4 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[#ba1a1a]">warning</span>
              <h3 class="text-base font-semibold text-[#1b1b1b]">Alertas de stock mínimo</h3>
            </div>
            <span class="text-2xl font-bold" [class]="alertas.total() > 0 ? 'text-[#ba1a1a]' : 'text-[#2e7d32]'">
              {{ alertas.total() }}
            </span>
          </div>
          @if (alertas.total() === 0) {
            <p class="py-2 text-sm text-[#4c4546]">No hay alertas de stock mínimo.</p>
          } @else {
            <ul class="divide-y divide-[#e2e2e2] text-sm">
              @for (a of alertas.alertas().slice(0, 5); track a.idProducto) {
                <li class="flex items-center justify-between py-2">
                  <span class="font-semibold text-[#1b1b1b]">{{ a.descripcion ?? a.codigoInterno }}</span>
                  <span class="text-[#4c4546]">
                    <strong class="text-[#ba1a1a]">{{ a.stockActual }}</strong> / mín. {{ a.stockMinimo }}
                  </span>
                </li>
              }
            </ul>
            <a
              routerLink="/inventario"
              [queryParams]="{ tab: 'alertas' }"
              class="mt-4 inline-block text-sm font-semibold text-[#ba1a1a] hover:underline"
            >
              Ver todas en Inventario
            </a>
          }
        </div>
      }
    </section>
  `,
})
export class DashboardComponent {
  protected readonly alertas = inject(AlertasStockService);
}
