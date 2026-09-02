import { Component } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  template: `
    <header class="fixed right-0 top-0 z-10 flex h-16 w-[calc(100%-260px)] items-center justify-between border-b border-outline-variant bg-background px-8">
      <div class="flex items-center gap-4">
        <h1 class="text-h3 font-bold text-on-background">Consola de administración</h1>
        <div class="relative hidden md:block">
          <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input
            class="w-64 rounded border border-outline-variant bg-surface-container-low py-2 pl-10 pr-4 text-sm text-on-background outline-none transition focus:border-primary"
            placeholder="Buscar..."
            type="text"
          />
        </div>
      </div>

      <div class="flex items-center gap-6">
        <button class="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-high" aria-label="notificaciones">
          <span class="material-symbols-outlined">notifications</span>
        </button>
        <div class="flex items-center gap-3 border-l border-outline-variant pl-6">
          <div class="flex flex-col items-end">
            <span class="text-sm font-semibold text-on-background">{{ userName }}</span>
            <span class="text-label-caps text-on-surface-variant">{{ userRole }}</span>
          </div>
          <img
            alt="Avatar de usuario"
            class="h-10 w-10 rounded-full border border-outline-variant object-cover"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAcxDCR3tC77sQZowTuWExvF0teFcV0RH4BqYs1BJuHFW5MVnwNt33_fA0PuxSpXJldRviiKW9FraR7xpkfh4Kch0olhpMp7cB5dqDgFqGziFCpIq0Ali6mg-n1A_YSenVa5uvEcMFkhHL9Aae9Di5bF9phc8HBNHpu9WwQk6Sg7Fe46gYGWztFW1hNOFlmDfrHuwxsBlhDMvUGzmZe9cG2Gi8QRUOyALbJVg9j9Qj2UM4S9airco28"
          />
          <button type="button" (click)="logout()" class="ml-2 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-background transition hover:bg-surface-container-high">
            Salir
          </button>
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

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

  logout(): void {
    this.authService.logout();
    this.router.navigateByUrl('/login');
  }
}
