import { Component } from '@angular/core';

@Component({
  selector: 'app-sales',
  standalone: true,
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Ventas</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Consulte y registre las ventas a clientes.</p>
        </div>
      </div>
    </section>
  `,
})
export class SalesComponent {}