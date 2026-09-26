import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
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
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  readonly loginForm: FormGroup;
  showPassword = false;
  isSubmitting = false;
  readonly errorMessage = signal('');

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router
  ) {
    this.loginForm = this.fb.nonNullable.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage.set('');
    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage.set(
          (err as { error?: { message?: string } })?.error?.message ??
            'No se pudo iniciar sesión',
        );
      },
    });
  }
}