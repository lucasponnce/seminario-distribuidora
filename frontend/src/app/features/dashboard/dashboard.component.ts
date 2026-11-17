import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { AlertasVencimientoService } from '../../core/services/lotes/alertas-vencimiento.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="mb-8 flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Panel principal</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Resumen operativo de depósito y alertas.</p>
        </div>
      </div>

      @if (alertasStock.habilitado()) {
        <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
          <!-- RF-26 / CU-38: resumen de alertas de stock mínimo (borde gris) -->
          <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
            <div class="mb-4 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[#ba1a1a]">warning</span>
                <h3 class="text-base font-semibold text-[#1b1b1b]">Alertas de stock mínimo</h3>
              </div>
              <span class="text-2xl font-bold text-[#1b1b1b]">
                {{ alertasStock.total() }}
              </span>
            </div>
            @if (alertasStock.total() === 0) {
              <p class="py-2 text-sm text-[#4c4546]">No hay alertas de stock mínimo.</p>
            } @else {
              <ul class="divide-y divide-[#e2e2e2] text-sm">
                @for (a of alertasStock.alertas().slice(0, 5); track a.idProducto) {
                  <li class="flex items-center justify-between py-2">
                    <span class="truncate font-semibold text-[#1b1b1b] mr-2">{{ a.descripcion ?? a.codigoInterno }}</span>
                    <span class="shrink-0 text-xs text-[#4c4546]">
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

          <!-- RF-28 / CU-39: resumen de lotes próximos a vencer (borde gris) -->
          <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
            <div class="mb-4 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[#ef6c00]">event_busy</span>
                <h3 class="text-base font-semibold text-[#1b1b1b]">Lotes próximos a vencer</h3>
              </div>
              <span class="text-2xl font-bold text-[#1b1b1b]">
                {{ alertasVencimiento.total() }}
              </span>
            </div>
            @if (alertasVencimiento.total() === 0) {
              <p class="py-2 text-sm text-[#4c4546]">No hay lotes próximos a vencer ni vencidos.</p>
            } @else {
              <ul class="divide-y divide-[#e2e2e2] text-sm">
                @for (v of alertasVencimiento.alertas().slice(0, 5); track v.lote.idLote) {
                  <li class="flex items-center justify-between py-2">
                    <div class="min-w-0 mr-2">
                      <div class="truncate font-semibold text-[#1b1b1b]">{{ v.lote.producto?.descripcion ?? 'Producto #' + v.lote.idProducto }}</div>
                      <div class="text-[11px] font-mono text-[#7e7576]">Lote {{ v.lote.numeroLote }} (cant: {{ v.lote.cantidad }})</div>
                    </div>
                    <span class="shrink-0 text-xs font-semibold" [class]="v.dias < 0 ? 'text-[#ba1a1a]' : 'text-[#ef6c00]'">
                      {{ v.diasTexto }}
                    </span>
                  </li>
                }
              </ul>
              <a
                routerLink="/inventario"
                [queryParams]="{ tab: 'vencimientos' }"
                class="mt-4 inline-block text-sm font-semibold text-[#ef6c00] hover:underline"
              >
                Ver todos en Inventario
              </a>
            }
          </div>
        </div>
      }
    </section>
  `,
})
export class DashboardComponent {
  protected readonly alertasStock = inject(AlertasStockService);
  protected readonly alertasVencimiento = inject(AlertasVencimientoService);
}
