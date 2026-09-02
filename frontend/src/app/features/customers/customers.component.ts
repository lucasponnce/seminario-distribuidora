import { Component } from '@angular/core';

@Component({
  selector: 'app-customers',
  standalone: true,
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Directorio de clientes</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Gestione compradores mayoristas y socios minoristas.</p>
        </div>
        <div class="flex items-center gap-4">
          <div class="relative">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576] text-sm">search</span>
            <input class="w-64 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-9 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]" placeholder="Buscar clientes..." type="text" />
          </div>
          <button class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition hover:bg-[#303030]">
            <span class="material-symbols-outlined text-sm">add</span>
            Nuevo cliente
          </button>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-[#e2e2e2] bg-[#ffffff] shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.05em]">Nombre</th>
                <th class="px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.05em]">Contacto</th>
                <th class="px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.05em]">Teléfono</th>
                <th class="px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.05em]">Estado</th>
              </tr>
            </thead>
            <tbody class="text-sm text-[#1b1b1b]">
              <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                <td class="px-4 py-4 font-semibold text-[#1b1b1b]">Apex Retail Group</td>
                <td class="px-4 py-4 text-[#4c4546]">Sarah Jenkins</td>
                <td class="px-4 py-4 text-[#4c4546]">+1 (555) 123-4567</td>
                <td class="px-4 py-4"><span class="inline-flex items-center gap-2 rounded-full border border-[#c8e6c9] bg-[#e8f5e9] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#2e7d32]"><span class="h-1.5 w-1.5 rounded-full bg-[#2e7d32]"></span> Activo</span></td>
              </tr>
              <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                <td class="px-4 py-4 font-semibold text-[#1b1b1b]">City Beverage Co.</td>
                <td class="px-4 py-4 text-[#4c4546]">Mark Thompson</td>
                <td class="px-4 py-4 text-[#4c4546]">+1 (555) 987-6543</td>
                <td class="px-4 py-4"><span class="inline-flex items-center gap-2 rounded-full border border-[#c8e6c9] bg-[#e8f5e9] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#2e7d32]"><span class="h-1.5 w-1.5 rounded-full bg-[#2e7d32]"></span> Activo</span></td>
              </tr>
              <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                <td class="px-4 py-4 font-semibold text-[#1b1b1b]">Downtown Liquors</td>
                <td class="px-4 py-4 text-[#4c4546]">Elena Rodriguez</td>
                <td class="px-4 py-4 text-[#4c4546]">+1 (555) 456-7890</td>
                <td class="px-4 py-4"><span class="inline-flex items-center gap-2 rounded-full border border-[#ffe0b2] bg-[#fff3e0] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#ef6c00]"><span class="h-1.5 w-1.5 rounded-full bg-[#ef6c00]"></span> Pendiente</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `,
})
export class CustomersComponent {}
