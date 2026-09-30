import { Component } from '@angular/core';

/**
 * Contenedor visual compartido por las pantallas públicas de autenticación
 * (login, recuperar contraseña y nueva contraseña): fondo, card centrada y logo.
 * El contenido se proyecta con `<ng-content />`.
 */
@Component({
  selector: 'app-auth-shell',
  standalone: true,
  template: `
    <div class="flex min-h-screen items-center justify-center bg-surface-bright px-4 py-10 text-on-surface antialiased selection:bg-primary selection:text-on-primary">
      <div class="w-full max-w-sm overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm">
        <div class="mb-6 text-center">
          <img
            alt="Distribuidora logo"
            class="mx-auto mb-4 h-24"
            src="assets/logo-distribuidora.png"
          />
        </div>

        <ng-content />
      </div>
    </div>
  `,
})
export class AuthShellComponent {}
