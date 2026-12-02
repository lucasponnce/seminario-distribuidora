import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { AlertasStockService } from '../../../core/services/stock/alertas-stock.service';
import { AlertasVencimientoService } from '../../../core/services/lotes/alertas-vencimiento.service';

@Component({
  selector: 'app-header',
  standalone: true,
  template: `
    <header class="fixed right-0 top-0 z-10 flex h-16 w-[calc(100%-260px)] items-center justify-between border-b border-outline-variant bg-background px-8">
      <div class="flex items-center gap-4">
        <h1 class="text-h3 font-bold text-on-background">Sistema de Gestión</h1>
      </div>

      <div class="flex items-center gap-6">
        @if (puedeVerAlertas) {
          <div class="relative">
            <button
              type="button"
              (click)="toggleDropdown()"
              class="relative flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-high"
              aria-label="Notificaciones"
            >
              <span class="material-symbols-outlined">notifications</span>
              @if (totalAlertas > 0) {
                <span class="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {{ totalAlertas }}
                </span>
              }
            </button>

            @if (dropdownOpen()) {
              <div class="absolute right-0 mt-2 w-80 rounded-xl border border-[#e2e8f0] bg-white p-2 shadow-lg z-50">
                <div class="border-b border-[#f1f5f9] px-3 py-2 text-xs font-semibold text-[#0f172a]">
                  Notificaciones de depósito
                </div>

                @if (totalAlertas === 0) {
                  <div class="px-3 py-4 text-center text-xs text-[#64748b]">
                    Sin alertas pendientes.
                  </div>
                } @else {
                  <div class="divide-y divide-[#f1f5f9]">
                    @if (alertasStock.habilitado() && alertasStock.total() > 0) {
                      <button
                        type="button"
                        (click)="irA('/inventario', 'alertas')"
                        class="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-[#f8fafc] rounded-lg transition-colors"
                      >
                        <span class="material-symbols-outlined text-amber-600 text-lg mt-0.5">warning</span>
                        <div class="text-xs">
                          <p class="font-semibold text-[#0f172a]">Stock mínimo</p>
                          <p class="text-[#475569]">
                            Hay {{ alertasStock.total() }} {{ alertasStock.total() === 1 ? 'producto' : 'productos' }} con stock mínimo alcanzado.
                          </p>
                        </div>
                      </button>
                    }

                    @if (alertasVencimiento.habilitado() && alertasVencimiento.total() > 0) {
                      <button
                        type="button"
                        (click)="irA('/lotes')"
                        class="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-[#f8fafc] rounded-lg transition-colors"
                      >
                        <span class="material-symbols-outlined text-red-600 text-lg mt-0.5">event_busy</span>
                        <div class="text-xs">
                          <p class="font-semibold text-[#0f172a]">Vencimiento próximo</p>
                          <p class="text-[#475569]">
                            Hay {{ alertasVencimiento.total() }} {{ alertasVencimiento.total() === 1 ? 'lote' : 'lotes' }} con vencimiento en 7 días o menos.
                          </p>
                        </div>
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }

        <div class="flex items-center gap-3 border-l border-outline-variant pl-6">
          <button
            type="button"
            (click)="cambiarPassword()"
            class="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-high"
            aria-label="Cambiar contraseña"
            title="Cambiar contraseña"
          >
            <span class="material-symbols-outlined">key</span>
          </button>
          <div class="flex flex-col items-end">
            <span class="text-sm font-semibold text-on-background">{{ userName }}</span>
            <span class="text-label-caps text-on-surface-variant">{{ userRole }}</span>
          </div>
          <span
            class="material-symbols-outlined flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant text-on-surface-variant"
            aria-label="Avatar de usuario"
          >
            account_circle
          </span>
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly alertasStock = inject(AlertasStockService);
  protected readonly alertasVencimiento = inject(AlertasVencimientoService);

  readonly dropdownOpen = signal(false);

  get puedeVerAlertas(): boolean {
    const role = this.authService.getCurrentUser()?.role;
    return role === 'administrador' || role === 'encargado_stock';
  }

  get totalAlertas(): number {
    const stock = this.alertasStock.habilitado() ? this.alertasStock.total() : 0;
    const venc = this.alertasVencimiento.habilitado() ? this.alertasVencimiento.total() : 0;
    return stock + venc;
  }

  toggleDropdown(): void {
    this.dropdownOpen.update((v) => !v);
  }

  irA(path: string, tab?: string): void {
    this.dropdownOpen.set(false);
    this.router.navigate([path], tab ? { queryParams: { tab } } : undefined);
  }

  cambiarPassword(): void {
    void this.router.navigateByUrl('/cambiar-password');
  }

  get userName(): string {
    return this.authService.getCurrentUser()?.name ?? 'Usuario';
  }

  get userRole(): string {
    const role = this.authService.getCurrentUser()?.role;
    if (!role) {
      return 'Usuario';
    }

    return {
      administrador: 'Administrador',
      vendedor: 'Vendedor',
      encargado_stock: 'Encargado de stock',
      encargado_devolucion: 'Encargado de devoluciones',
    }[role];
  }
}
