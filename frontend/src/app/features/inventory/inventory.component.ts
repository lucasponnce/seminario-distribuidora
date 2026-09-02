import { Component } from '@angular/core';

@Component({
  selector: 'app-inventory',
  standalone: true,
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Inventario</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Monitoree el estado del stock y el movimiento de depósito.</p>
        </div>
        <button class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-6 py-2.5 text-sm font-semibold text-[#ffffff] transition hover:bg-[#303030]">
          <span class="material-symbols-outlined text-base">add</span>
          Nuevo ingreso
        </button>
      </div>

      <div class="grid gap-5 md:grid-cols-3">
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Total de SKUs</p>
          <p class="mt-4 text-[28px] font-bold text-[#1b1b1b]">1.240</p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Stock bajo</p>
          <p class="mt-4 text-[28px] font-bold text-[#ef6c00]">34</p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Lotes por vencer</p>
          <p class="mt-4 text-[28px] font-bold text-[#ba1a1a]">12</p>
        </div>
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-6 shadow-sm">
        <div class="mb-5 flex items-center justify-between gap-4">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]" placeholder="Buscar en inventario..." type="text" />
          </div>
          <button class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]">
            Filtros
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Categoría</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Estado</th>
              </tr>
            </thead>
            <tbody class="text-sm text-[#1b1b1b]">
              <tr class="border-t border-[#e2e2e2]">
                <td class="px-4 py-4 font-medium">Vista de depósito</td>
                <td class="px-4 py-4 text-[#4c4546]">General</td>
                <td class="px-4 py-4 text-right">—</td>
                <td class="px-4 py-4 text-right"><span class="rounded-full bg-[#e8f5e9] px-2.5 py-1 text-[11px] font-semibold text-[#2e7d32]">Disponible</span></td>
              </tr>
              <tr class="border-t border-[#e2e2e2]">
                <td class="px-4 py-4 font-medium">Cola de reposición</td>
                <td class="px-4 py-4 text-[#4c4546]">Operaciones</td>
                <td class="px-4 py-4 text-right">—</td>
                <td class="px-4 py-4 text-right"><span class="rounded-full bg-[#fff3e0] px-2.5 py-1 text-[11px] font-semibold text-[#ef6c00]">Revisar</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `,
})
export class InventoryComponent {}
