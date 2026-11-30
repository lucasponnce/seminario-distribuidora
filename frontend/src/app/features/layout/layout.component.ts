import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { HeaderComponent } from '../shared/header/header.component';
import { AlertPopoutComponent } from '../shared/alert-popout/alert-popout.component';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { AlertasVencimientoService } from '../../core/services/lotes/alertas-vencimiento.service';
import { SidebarComponent } from '../shared/sidebar/sidebar.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    SidebarComponent,
    HeaderComponent,
    AlertPopoutComponent,
    RouterOutlet,
  ],
  template: `
    <div class="min-h-screen bg-background text-on-background">
      <app-sidebar />
      <div class="ml-[260px] flex min-h-screen flex-col">
        <app-header />
        <div class="mt-16 flex flex-1 flex-col">
          <main class="flex-1 overflow-y-auto bg-background p-5 lg:p-6">
            <router-outlet />
          </main>
        </div>
      </div>
      <div class="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        <app-alert-popout
          class="pointer-events-auto"
          storageKey="bf_stock_popout_dismissed"
          icon="warning"
          iconBg="bg-[#fee2e2] text-[#dc2626]"
          btnBg="bg-[#dc2626] hover:bg-[#b91c1c]"
          title="Stock mínimo"
          [message]="'Hay ' + alertasStock.total() + (alertasStock.total() === 1 ? ' producto' : ' productos') + ' con stock mínimo alcanzado.'"
          tab="alertas"
          [activo]="alertasStock.habilitado() && alertasStock.total() > 0"
        />
        <app-alert-popout
          class="pointer-events-auto"
          storageKey="bf_vencimiento_popout_dismissed"
          icon="event_busy"
          iconBg="bg-[#fef9c3] text-[#ca8a04]"
          btnBg="bg-[#eab308] hover:bg-[#ca8a04] !text-[#1b1b1b]"
          title="Lotes por vencer"
          [message]="'Hay ' + alertasVencimiento.total() + (alertasVencimiento.total() === 1 ? ' lote' : ' lotes') + ' con vencimiento en 7 días o menos en depósito.'"
          tab="vencimientos"
          [activo]="alertasVencimiento.habilitado() && alertasVencimiento.total() > 0"
        />
      </div>
    </div>
  `,
})
export class LayoutComponent implements OnInit, OnDestroy {
  protected readonly alertasStock = inject(AlertasStockService);
  protected readonly alertasVencimiento = inject(AlertasVencimientoService);

  ngOnInit(): void {
    this.alertasStock.iniciarPolling();
    this.alertasVencimiento.iniciarPolling();
  }

  ngOnDestroy(): void {
    this.alertasStock.detenerPolling();
    this.alertasVencimiento.detenerPolling();
  }
}
