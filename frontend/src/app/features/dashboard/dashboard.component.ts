import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="mb-8 flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Dashboard</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Resumen operativo.</p>
        </div>
        <div class="text-right text-sm text-[#4c4546]">
          <p>Última sincronización: <span class="font-medium text-[#1b1b1b]">Hoy a las 09:30</span></p>
        </div>
      </div>

      <div class="grid gap-5 md:grid-cols-3">
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Ventas hoy</p>
          <p class="mt-4 text-[28px] font-bold text-[#1b1b1b]">$ 48.250</p>
          <p class="mt-2 text-sm text-[#4c4546]">+12,4% vs. ayer</p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Pedidos activos</p>
          <p class="mt-4 text-[28px] font-bold text-[#1b1b1b]">128</p>
          <p class="mt-2 text-sm text-[#4c4546]">18 requieren revisión</p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Stock bajo</p>
          <p class="mt-4 text-[28px] font-bold text-[#1b1b1b]">14</p>
          <p class="mt-2 text-sm text-[#4c4546]">2 ítems críticos</p>
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-6 shadow-sm">
          <div class="mb-5 flex items-center justify-between">
            <h3 class="text-xl font-semibold text-[#1b1b1b]">Resumen operativo</h3>
            <span class="rounded-full bg-[#e8f5e9] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#2e7d32]">Estable</span>
          </div>
          <div class="flex h-48 items-end gap-3 rounded-lg bg-[#f3f3f3] p-4">
            <div class="flex h-20 w-full items-end justify-center rounded-t-md bg-[#d9d9d9]" style="width: 18%"></div>
            <div class="flex h-28 w-full items-end justify-center rounded-t-md bg-[#cfcfcf]" style="width: 18%"></div>
            <div class="flex h-32 w-full items-end justify-center rounded-t-md bg-[#8a8a8a]" style="width: 18%"></div>
            <div class="flex h-40 w-full items-end justify-center rounded-t-md bg-[#1b1b1b]" style="width: 18%"></div>
            <div class="flex h-36 w-full items-end justify-center rounded-t-md bg-[#5c5c5c]" style="width: 18%"></div>
            <div class="flex h-28 w-full items-end justify-center rounded-t-md bg-[#d3d3d3]" style="width: 10%"></div>
          </div>
        </div>

        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-6 shadow-sm">
          <h3 class="text-xl font-semibold text-[#1b1b1b]">Actividad reciente</h3>
          <div class="mt-5 space-y-4">
            <div class="border-b border-[#e2e2e2] pb-3">
              <p class="text-sm font-medium text-[#1b1b1b]">Revisión de inventario completada</p>
              <p class="mt-1 text-xs text-[#4c4546]">Hace 2 horas</p>
            </div>
            <div class="border-b border-[#e2e2e2] pb-3">
              <p class="text-sm font-medium text-[#1b1b1b]">Entrega de proveedor programada</p>
              <p class="mt-1 text-xs text-[#4c4546]">Hoy a las 08:15</p>
            </div>
            <div>
              <p class="text-sm font-medium text-[#1b1b1b]">Pedido de cliente pendiente de validación</p>
              <p class="mt-1 text-xs text-[#4c4546]">Hoy a las 07:40</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class DashboardComponent {}
