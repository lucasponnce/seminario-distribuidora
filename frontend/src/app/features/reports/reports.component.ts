import { Component } from '@angular/core';

@Component({
  selector: 'app-reports',
  standalone: true,
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Reportes</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Analíticas operativas y reportes resumidos.</p>
        </div>
      </div>

      <div class="grid gap-5 md:grid-cols-3">
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Ingresos</p>
          <p class="mt-4 text-[28px] font-bold text-[#1b1b1b]">$ 182.400</p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Margen</p>
          <p class="mt-4 text-[28px] font-bold text-[#1b1b1b]">24.8%</p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-[#ffffff] p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Pérdidas</p>
          <p class="mt-4 text-[28px] font-bold text-[#ba1a1a]">$ 3.120</p>
        </div>
      </div>
    </section>
  `,
})
export class ReportsComponent {}
