import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { HeaderComponent } from '../shared/header/header.component';
import { StockAlertPopoutComponent } from '../shared/stock-alert-popout/stock-alert-popout.component';
import { VencimientoAlertPopoutComponent } from '../shared/vencimiento-alert-popout/vencimiento-alert-popout.component';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { AlertasVencimientoService } from '../../core/services/lotes/alertas-vencimiento.service';
import { SidebarComponent } from '../shared/sidebar/sidebar.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    SidebarComponent,
    HeaderComponent,
    StockAlertPopoutComponent,
    VencimientoAlertPopoutComponent,
    RouterOutlet,
  ],
  template: `
    <div class="min-h-screen bg-background text-on-background">
      <app-sidebar />
      <div class="ml-[260px] flex min-h-screen flex-col">
        <app-header />
        <div class="mt-16 flex flex-1 flex-col">
          <main class="flex-1 overflow-y-auto bg-background p-8">
            <router-outlet />
          </main>
        </div>
      </div>
      <div class="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        <app-stock-alert-popout class="pointer-events-auto" />
        <app-vencimiento-alert-popout class="pointer-events-auto" />
      </div>
    </div>
  `,
})
export class LayoutComponent implements OnInit, OnDestroy {
  private readonly alertasStock = inject(AlertasStockService);
  private readonly alertasVencimiento = inject(AlertasVencimientoService);

  ngOnInit(): void {
    this.alertasStock.iniciarPolling();
    this.alertasVencimiento.iniciarPolling();
  }

  ngOnDestroy(): void {
    this.alertasStock.detenerPolling();
    this.alertasVencimiento.detenerPolling();
  }
}
