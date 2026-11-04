import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { AlertasStockService } from '../../../core/services/stock/alertas-stock.service';

@Component({
  selector: 'app-header',
  standalone: true,
  template: `
    <header class="fixed right-0 top-0 z-10 flex h-16 w-[calc(100%-260px)] items-center justify-between border-b border-outline-variant bg-background px-8">
      <div class="flex items-center gap-4">
        <h1 class="text-h3 font-bold text-on-background">Sistema de Gestión</h1>
      </div>

      <div class="flex items-center gap-6">
        @if (alertas.habilitado()) {
          <div class="relative">
            <button
              type="button"
              class="relative flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-high"
              aria-label="notificaciones"
              aria-haspopup="true"
              [attr.aria-expanded]="abierto()"
              (click)="toggle()"
            >
              <span class="material-symbols-outlined">notifications</span>
              @if (alertas.total() > 0) {
                <span class="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ba1a1a] px-1 text-[11px] font-bold leading-none text-white">
                  {{ alertas.total() > 99 ? '99+' : alertas.total() }}
                </span>
              }
            </button>

            @if (abierto()) {
              <div class="absolute right-0 top-12 w-96 overflow-hidden rounded-xl border border-outline-variant bg-white shadow-lg" role="dialog" aria-label="Alertas de stock mínimo">
                <div class="flex items-center gap-2 border-b border-outline-variant px-4 py-3">
                  <span class="material-symbols-outlined text-[#ba1a1a]">warning</span>
                  <h3 class="text-sm font-semibold text-on-background">Stock mínimo alcanzado</h3>
                </div>
                @if (alertas.total() === 0) {
                  <p class="px-4 py-6 text-center text-sm text-on-surface-variant">No hay alertas de stock mínimo</p>
                } @else {
                  <ul class="max-h-80 divide-y divide-outline-variant overflow-y-auto">
                    @for (a of alertas.alertas(); track a.idProducto) {
                      <li class="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                        <div class="min-w-0">
                          <div class="truncate font-semibold text-on-background">{{ a.descripcion ?? 'Producto #' + a.idProducto }}</div>
                          <div class="font-mono text-xs text-on-surface-variant">{{ a.codigoInterno }}</div>
                        </div>
                        <div class="shrink-0 text-right text-xs text-on-surface-variant">
                          <div>Stock: <strong class="text-[#ba1a1a]">{{ a.stockActual }}</strong> / mín. {{ a.stockMinimo }}</div>
                          <div>Faltan <strong>{{ a.faltante }}</strong></div>
                        </div>
                      </li>
                    }
                  </ul>
                }
                <div class="border-t border-outline-variant p-3">
                  <button
                    type="button"
                    class="w-full rounded-lg bg-[#ba1a1a] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#93000a]"
                    (click)="verTodas()"
                  >
                    Ver todas en Inventario
                  </button>
                </div>
              </div>
            }
          </div>
        }
        <div class="flex items-center gap-3 border-l border-outline-variant pl-6">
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
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly router = inject(Router);
  protected readonly alertas = inject(AlertasStockService);

  readonly abierto = signal(false);

  constructor(
    private readonly authService: AuthService
  ) {}

  toggle(): void {
    this.abierto.update((v) => !v);
  }

  verTodas(): void {
    this.abierto.set(false);
    this.router.navigate(['/inventario'], { queryParams: { tab: 'alertas' } });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.abierto() && !this.host.nativeElement.contains(event.target)) {
      this.abierto.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.abierto.set(false);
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
