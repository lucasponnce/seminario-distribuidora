import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { HeaderComponent } from '../shared/header/header.component';
import { StockAlertBannerComponent } from '../shared/stock-alert-banner/stock-alert-banner.component';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { SidebarComponent } from '../shared/sidebar/sidebar.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [SidebarComponent, HeaderComponent, StockAlertBannerComponent, RouterOutlet],
  template: `
    <div class="min-h-screen bg-background text-on-background">
      <app-sidebar />
      <div class="ml-[260px] flex min-h-screen flex-col">
        <app-header />
        <div class="mt-16 flex flex-1 flex-col">
          <app-stock-alert-banner />
          <main class="flex-1 overflow-y-auto bg-background p-8">
            <router-outlet />
          </main>
        </div>
      </div>
    </div>
  `,
})
export class LayoutComponent implements OnInit, OnDestroy {
  private readonly alertas = inject(AlertasStockService);

  ngOnInit(): void {
    this.alertas.iniciarPolling();
  }

  ngOnDestroy(): void {
    this.alertas.detenerPolling();
  }
}
