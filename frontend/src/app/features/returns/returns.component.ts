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
        <button class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-6 py-2.5 text-sm font-semibold text-[#ffffff] transition hover:bg-[#303030]">
          <span class="material-symbols-outlined text-base">assignment_return</span>
          Nueva devolución
        </button>
      </div>

      <div class="grid gap-5 md:grid-cols-3">
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Solicitudes abiertas</p>
          <p class="mt-4 text-[28px] font-bold text-[#1b1b1b]">18</p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Aprobadas</p>
          <p class="mt-4 text-[28px] font-bold text-[#1b1b1b]">11</p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Pendientes de revisión</p>
          <p class="mt-4 text-[28px] font-bold text-[#ef6c00]">7</p>
        </div>
      </div>
    </section>
  `,
})
export class ReturnsComponent {}
