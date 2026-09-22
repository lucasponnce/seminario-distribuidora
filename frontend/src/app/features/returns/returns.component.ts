import { Component } from '@angular/core';

@Component({
  selector: 'app-returns',
  standalone: true,
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Devoluciones</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Siga los pedidos de devolución y la recuperación de producto.</p>
        </div>
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-10 text-center shadow-sm">
        <p class="text-base font-semibold text-[#1b1b1b]">Módulo en construcción</p>
        <p class="mt-1 text-sm text-[#4c4546]">Se cargará cuando estén disponibles los datos del backend.</p>
      </div>
    </section>
  `,
})
export class ReturnsComponent {}