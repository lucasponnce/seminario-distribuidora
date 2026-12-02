import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { AuthService } from './core/auth/auth.service';
import { guestGuard } from './core/auth/guest.guard';
import { roleGuard } from './core/auth/role.guard';
import { LayoutComponent } from './features/layout/layout.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  // Flujo de recuperación de contraseña. Va FUERA del bloque con authGuard a propósito:
  // quien olvidó la contraseña no tiene sesión, y con el token de la query string.
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [
          () => {
            const auth = inject(AuthService);
            const router = inject(Router);
            const role = auth.getCurrentUser()?.role;
            if (role === 'administrador') return router.createUrlTree(['/dashboard']);
            if (role === 'encargado_stock') return router.createUrlTree(['/inventario']);
            if (role === 'vendedor') return router.createUrlTree(['/ventas']);
            if (role === 'encargado_devolucion') return router.createUrlTree(['/devoluciones']);
            return router.createUrlTree(['/login']);
          },
        ],
        children: [],
      },
      {
        path: 'dashboard',
        canActivate: [roleGuard],
        data: { roles: ['administrador'] },
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'inventario',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'encargado_stock'] },
        loadComponent: () => import('./features/inventory/inventory.component').then((m) => m.InventoryComponent),
      },
      {
        path: 'categorias',
        canActivate: [roleGuard],
        data: { roles: ['administrador'] },
        loadComponent: () => import('./features/categories/categories.component').then((m) => m.CategoriesComponent),
      },
      {
        path: 'productos',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'encargado_stock', 'vendedor'] },
        loadComponent: () => import('./features/products/products.component').then((m) => m.ProductsComponent),
      },
      {
        path: 'lotes',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'encargado_stock'] },
        loadComponent: () => import('./features/lotes/lotes.component').then((m) => m.LotesComponent),
      },
      {
        path: 'ventas',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'vendedor', 'encargado_stock', 'encargado_devolucion'] },
        loadComponent: () => import('./features/sales/sales.component').then((m) => m.SalesComponent),
      },
      {
        path: 'compras',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'encargado_stock'] },
        loadComponent: () => import('./features/purchases/purchases.component').then((m) => m.PurchasesComponent),
      },
      {
        path: 'reportes',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'devoluciones',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'encargado_devolucion'] },
        loadComponent: () => import('./features/returns/returns.component').then((m) => m.ReturnsComponent),
      },
      {
        path: 'clientes',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'vendedor'] },
        loadComponent: () => import('./features/customers/customers.component').then((m) => m.CustomersComponent),
      },
      {
        path: 'usuarios',
        canActivate: [roleGuard],
        data: { roles: ['administrador'] },
        loadComponent: () => import('./features/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'proveedores',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'encargado_stock'] },
        loadComponent: () => import('./features/providers/providers.component').then((m) => m.ProvidersComponent),
      },
      {
        path: 'trazabilidad',
        canActivate: [roleGuard],
        data: { roles: ['administrador', 'encargado_stock'] },
        loadComponent: () => import('./features/trazabilidad/trazabilidad.component').then((m) => m.TrazabilidadComponent),
      },
      {
        path: 'copias-seguridad',
        canActivate: [roleGuard],
        data: { roles: ['administrador'] },
        loadComponent: () => import('./features/backups/backups.component').then((m) => m.BackupsComponent),
      },
      {
        path: 'cambiar-password',
        loadComponent: () => import('./features/auth/change-password/change-password.component').then((m) => m.ChangePasswordComponent),
      },
      {
        path: 'auditoria',
        redirectTo: 'trazabilidad',
        pathMatch: 'full',
      },
    ],
  },
  { path: '**', redirectTo: '/login' },
];
