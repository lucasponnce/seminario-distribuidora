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
      </div>
    </section>
  `,
})
export class InventoryComponent {}