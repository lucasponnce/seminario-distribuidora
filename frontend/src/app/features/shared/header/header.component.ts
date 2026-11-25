import { Component, inject } from '@angular/core';

import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  template: `
    <header class="fixed right-0 top-0 z-10 flex h-16 w-[calc(100%-260px)] items-center justify-between border-b border-outline-variant bg-background px-8">
      <div class="flex items-center gap-4">
        <h1 class="text-h3 font-bold text-on-background">Sistema de Gestión</h1>
      </div>

      <div class="flex items-center gap-6">
        <button
          type="button"
          class="relative flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-high"
          aria-label="Notificaciones"
        >
          <span class="material-symbols-outlined">notifications</span>
        </button>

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
  private readonly authService = inject(AuthService);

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
