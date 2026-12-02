import { NgFor } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';
import { UserRole } from '../../../core/auth/auth.model';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  roles?: UserRole[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [NgFor, RouterLink, RouterLinkActive],
  template: `
    <aside class="fixed left-0 top-0 z-20 flex h-screen w-[260px] flex-col bg-tertiary-container py-4 text-white shadow-[6px_0_18px_rgba(0,0,0,0.08)]">
      <div class="mb-8 flex items-center px-6">
        <img
          alt="Distribuidora logo"
          class="h-10 w-auto object-contain"
          src="assets/logo-distribuidora-dark.png"
        />
      </div>

      <nav class="flex flex-1 flex-col gap-1 px-3">
        <a
          *ngFor="let item of visibleNavItems"
          [routerLink]="item.path"
          routerLinkActive="border-l-4 border-white bg-white/10 text-white font-medium"
          class="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm text-on-tertiary-container transition hover:bg-white/5 hover:text-white"
        >
          <span class="material-symbols-outlined text-[19px]">{{ item.icon }}</span>
          <span class="tracking-[-0.01em]">{{ item.label }}</span>
        </a>
      </nav>

      <div class="mt-auto border-t border-white/10 px-3 pt-3">
        <button
          type="button"
          (click)="logout()"
          class="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm text-on-tertiary-container transition hover:bg-white/5 hover:text-white"
        >
          <span class="material-symbols-outlined text-[19px]">logout</span>
          <span class="tracking-[-0.01em]">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private readonly navItems: NavItem[] = [
    { label: 'Panel principal', path: '/dashboard', icon: 'dashboard', roles: ['administrador'] },
    {
      label: 'Inventario',
      path: '/inventario',
      icon: 'inventory_2',
      roles: ['administrador', 'encargado_stock'],
    },
    { label: 'Categorías', path: '/categorias', icon: 'category', roles: ['administrador'] },
    { label: 'Productos', path: '/productos', icon: 'wine_bar', roles: ['administrador', 'encargado_stock', 'vendedor'] },
    {
      label: 'Lotes',
      path: '/lotes',
      icon: 'inventory',
      roles: ['administrador', 'encargado_stock'],
    },
    {
      label: 'Ventas',
      path: '/ventas',
      icon: 'payments',
      roles: ['administrador', 'vendedor', 'encargado_stock', 'encargado_devolucion'],
    },
    {
      label: 'Compras',
      path: '/compras',
      icon: 'shopping_cart',
      roles: ['administrador', 'encargado_stock'],
    },
    {
      label: 'Trazabilidad y auditoría',
      path: '/trazabilidad',
      icon: 'history',
      roles: ['administrador', 'encargado_stock'],
    },
    { label: 'Proveedores', path: '/proveedores', icon: 'conveyor_belt', roles: ['administrador', 'encargado_stock'] },
    { label: 'Clientes', path: '/clientes', icon: 'group', roles: ['administrador', 'vendedor'] },
    {
      label: 'Usuarios',
      path: '/usuarios',
      icon: 'manage_accounts',
      roles: ['administrador'],
    },
    {
      label: 'Copias de seguridad',
      path: '/copias-seguridad',
      icon: 'backup',
      roles: ['administrador'],
    },
    {
      label: 'Devoluciones',
      path: '/devoluciones',
      icon: 'assignment_return',
      roles: ['administrador', 'encargado_devolucion'],
    },
  ];

  get visibleNavItems(): NavItem[] {
    const userRole = this.authService.getCurrentUser()?.role;
    if (!userRole) {
      return this.navItems;
    }

    return this.navItems.filter((item) => !item.roles || item.roles.includes(userRole));
  }

  logout(): void {
    this.authService.logout();
    this.router.navigateByUrl('/login');
  }
}