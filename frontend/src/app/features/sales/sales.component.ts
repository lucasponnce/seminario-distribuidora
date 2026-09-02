import { Component } from '@angular/core';

@Component({
  selector: 'app-sales',
  standalone: true,
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Nueva venta</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Registrar una nueva transacción y movimiento de inventario.</p>
        </div>
        <div class="text-right text-sm text-[#4c4546]">
          <p>Fecha: <span class="font-medium text-[#1b1b1b]">Oct 26, 2023</span></p>
          <p>Ticket: <span class="font-medium text-[#1b1b1b]">#SAL-88291</span></p>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-6">
        <div class="col-span-12 lg:col-span-8 space-y-6">
          <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-6 shadow-sm">
            <div class="grid gap-6 md:grid-cols-2">
              <div>
                <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Cliente</label>
                <div class="relative">
                  <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">person</span>
                  <select class="w-full appearance-none rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-3 pl-10 pr-10 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]">
                    <option value="" selected disabled>Seleccionar o buscar cliente...</option>
                    <option>Downtown Liquors Inc.</option>
                    <option>Main St Market</option>
                    <option>City Bar Supply</option>
                  </select>
                  <span class="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#7e7576] pointer-events-none">expand_more</span>
                </div>
              </div>

              <div>
                <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Agregar producto</label>
                <div class="flex">
                  <div class="relative flex-1">
                    <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
                    <input class="w-full rounded-l-lg border border-[#e2e2e2] border-r-0 bg-[#f3f3f3] py-3 pl-10 pr-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]" placeholder="Buscar por nombre o SKU..." type="text" />
                  </div>
                  <button class="flex items-center justify-center rounded-r-lg border border-[#e2e2e2] bg-[#e8e8e8] px-4 text-[#1b1b1b] transition hover:bg-[#d9d9d9]">
                    <span class="material-symbols-outlined">barcode_scanner</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="overflow-hidden rounded-xl border border-[#e2e2e2] bg-[#ffffff] shadow-sm">
            <div class="overflow-x-auto">
              <table class="w-full border-collapse text-left">
                <thead>
                  <tr class="bg-[#f3f3f3] text-[#4c4546]">
                    <th class="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.05em]">Producto</th>
                    <th class="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.05em] text-right">Cant.</th>
                    <th class="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.05em] text-right">Precio unit.</th>
                    <th class="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.05em] text-right">Subtotal</th>
                    <th class="w-10 px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody class="text-sm text-[#1b1b1b]">
                  <tr class="border-t border-[#e2e2e2]">
                    <td class="px-4 py-4">
                      <div class="font-medium">Premium Lager - 24 Pack</div>
                      <div class="mt-1 text-xs text-[#4c4546]">SKU: BEER-PL-24</div>
                    </td>
                    <td class="px-4 py-4 text-right"><input class="ml-auto w-20 rounded border border-[#e2e2e2] bg-[#ffffff] px-2 py-1 text-right outline-none focus:border-[#000000]" type="number" value="10" /></td>
                    <td class="px-4 py-4 text-right">$22.50</td>
                    <td class="px-4 py-4 text-right font-medium">$225.00</td>
                    <td class="px-4 py-4 text-center"><button class="text-[#4c4546] transition hover:text-[#ba1a1a]"><span class="material-symbols-outlined text-[20px]">close</span></button></td>
                  </tr>
                  <tr class="border-t border-[#e2e2e2]">
                    <td class="px-4 py-4">
                      <div class="font-medium">Craft IPA Keg - 50L</div>
                      <div class="mt-1 text-xs text-[#4c4546]">SKU: KEG-IPA-50</div>
                    </td>
                    <td class="px-4 py-4 text-right"><input class="ml-auto w-20 rounded border border-[#e2e2e2] bg-[#ffffff] px-2 py-1 text-right outline-none focus:border-[#000000]" type="number" value="2" /></td>
                    <td class="px-4 py-4 text-right">$145.00</td>
                    <td class="px-4 py-4 text-right font-medium">$290.00</td>
                    <td class="px-4 py-4 text-center"><button class="text-[#4c4546] transition hover:text-[#ba1a1a]"><span class="material-symbols-outlined text-[20px]">close</span></button></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <aside class="col-span-12 flex flex-col gap-6 lg:col-span-4">
          <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-6 shadow-sm">
            <h3 class="text-xl font-semibold text-[#1b1b1b]">Resumen</h3>
            <div class="mt-5 space-y-3 text-sm text-[#4c4546]">
              <div class="flex items-center justify-between"><span>Subtotal</span><span class="font-medium text-[#1b1b1b]">$515.00</span></div>
              <div class="flex items-center justify-between"><span>Impuestos</span><span class="font-medium text-[#1b1b1b]">$41.20</span></div>
              <div class="flex items-center justify-between"><span>Envío</span><span class="font-medium text-[#1b1b1b]">$0.00</span></div>
            </div>
            <div class="mt-5 border-t border-[#e2e2e2] pt-5">
              <div class="flex items-center justify-between text-base font-semibold text-[#1b1b1b]">
                <span>Total</span>
                <span>$556.20</span>
              </div>
            </div>
          </div>

          <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-6 shadow-sm">
            <h3 class="text-xl font-semibold text-[#1b1b1b]">Pago</h3>
            <div class="mt-5 space-y-3">
              <button class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-left text-sm font-medium text-[#1b1b1b] hover:bg-[#e8e8e8]">Efectivo</button>
              <button class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-left text-sm font-medium text-[#1b1b1b] hover:bg-[#e8e8e8]">Tarjeta</button>
              <button class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-left text-sm font-medium text-[#1b1b1b] hover:bg-[#e8e8e8]">Transferencia</button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  `,
})
export class SalesComponent {}
