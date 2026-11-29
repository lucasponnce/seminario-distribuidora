import { Component, inject, signal } from "@angular/core";
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";

import { AuthService } from "../../../core/auth/auth.service";
import { extractErrorMessage } from "../../../core/utils/api-error.util";
import { AuthShellComponent } from "../auth-shell.component";

@Component({
  selector: "app-login",
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  template: `
    <app-auth-shell>
      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-4">
        <div>
          <label for="username" class="mb-2 block text-label-caps font-bold uppercase tracking-wider text-primary">
            Usuario
          </label>
          <div class="relative">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">person</span>
            <input
              id="username"
              name="username"
              type="text"
              formControlName="username"
              autocomplete="username"
              class="w-full rounded-lg border border-outline-variant bg-surface py-3 pl-10 pr-4 text-body-lg text-on-surface outline-none transition-colors duration-200 focus:border-primary focus:ring-2 focus:ring-primary placeholder:text-on-surface-variant/50"
            />
          </div>
          @if (loginForm.get('username')?.touched && loginForm.get('username')?.hasError('required')) {
            <p class="mt-1 text-sm font-medium text-[#ba1a1a]" role="alert">
              El usuario es requerido.
            </p>
          }
        </div>

        <div>
          <label for="password" class="mb-2 block text-label-caps font-bold uppercase tracking-wider text-primary">
            Contraseña
          </label>
          <div class="relative">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">lock</span>
            <input
              id="password"
              name="password"
              [type]="showPassword ? 'text' : 'password'"
              formControlName="password"
              autocomplete="current-password"
              class="w-full rounded-lg border border-outline-variant bg-surface py-3 pl-10 pr-10 text-body-lg text-on-surface outline-none transition-colors duration-200 focus:border-primary focus:ring-2 focus:ring-primary placeholder:text-on-surface-variant/50"
            />
            <button
              type="button"
              (click)="togglePassword()"
              [attr.aria-label]="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant transition hover:text-on-background"
            >
              <span class="material-symbols-outlined">{{ showPassword ? 'visibility_off' : 'visibility' }}</span>
            </button>
          </div>
          @if (loginForm.get('password')?.touched && loginForm.get('password')?.hasError('required')) {
            <p class="mt-1 text-sm font-medium text-[#ba1a1a]" role="alert">
              La contraseña es requerida.
            </p>
          }
        </div>

        @if (errorMessage()) {
          <p class="text-sm font-medium text-[#ba1a1a]" role="alert">
            {{ errorMessage() }}
          </p>
        }

        <button
          type="submit"
          [disabled]="isSubmitting"
          class="flex w-full items-center justify-center rounded-full bg-primary px-6 py-4 text-kiosk-action text-on-primary transition-all duration-200 hover:bg-secondary disabled:opacity-60"
        >
          {{ isSubmitting ? 'Ingresando...' : 'Iniciar sesión' }}
        </button>

        <a
          routerLink="/forgot-password"
          class="block text-center text-sm font-medium text-secondary underline-offset-4 transition-colors duration-200 hover:text-primary hover:underline"
        >
          ¿Olvidaste tu contraseña?
        </a>
      </form>
    </app-auth-shell>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loginForm: FormGroup = this.fb.nonNullable.group({
    username: ["", [Validators.required]],
    password: ["", [Validators.required]],
  });

  showPassword = false;
  isSubmitting = false;
  readonly errorMessage = signal("");

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage.set("");
    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        const role = this.authService.getCurrentUser()?.role;
        const landing: Record<string, string> = {
          administrador: '/dashboard',
          vendedor: '/ventas',
          encargado_stock: '/inventario',
          encargado_devolucion: '/devoluciones',
        };
        this.router.navigateByUrl(landing[role ?? ''] ?? '/dashboard');
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage.set(
          extractErrorMessage(err, "No se pudo iniciar sesión")
        );
      },
    });
  }
}