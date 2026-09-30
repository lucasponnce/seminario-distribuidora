import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthApiService } from '../../../core/services/auth/auth.api.service';
import { extractBackendErrorMessage } from '../../../core/services/auth/auth-error.util';
import { AuthShellComponent } from '../auth-shell.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  template: `
    <app-auth-shell>
      @if (sent()) {
        <div class="space-y-4 text-center">
          <span class="material-symbols-outlined text-5xl text-success">mark_email_read</span>
          <h2 class="text-h3 font-bold text-on-surface">Revisá tu correo</h2>
          <p class="text-body-md text-on-surface-variant">
            {{ successMessage() }}
          </p>
          <p class="text-body-md text-on-surface-variant">
            El link vence en 1 hora. Si no lo recibís, fijate en la carpeta de spam.
          </p>
          <a
            routerLink="/login"
            class="flex w-full items-center justify-center rounded-full border border-outline-variant px-6 py-3 text-kiosk-action text-on-surface transition-all duration-200 hover:bg-surface-container"
          >
            Volver al inicio de sesión
          </a>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          <div class="text-center">
            <h2 class="text-h3 font-bold text-on-surface">Recuperar contraseña</h2>
            <p class="mt-1 text-body-md text-on-surface-variant">
              Ingresá el email con el que te registraste y te enviamos un link para
              elegir una nueva contraseña.
            </p>
          </div>

          <div>
            <label for="email" class="mb-2 block text-label-caps font-bold uppercase tracking-wider text-primary">
              Email
            </label>
            <div class="relative">
              <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">mail</span>
              <input
                id="email"
                name="email"
                type="email"
                formControlName="email"
                autocomplete="email"
                class="w-full rounded-lg border border-outline-variant bg-surface py-3 pl-10 pr-4 text-body-lg text-on-surface outline-none transition-colors duration-200 focus:border-primary focus:ring-2 focus:ring-primary placeholder:text-on-surface-variant/50"
              />
            </div>
            @if (form.get('email')?.touched && form.get('email')?.hasError('required')) {
              <p class="mt-1 text-sm font-medium text-[#ba1a1a]" role="alert">
                El email es requerido.
              </p>
            }
            @if (form.get('email')?.touched && form.get('email')?.hasError('email')) {
              <p class="mt-1 text-sm font-medium text-[#ba1a1a]" role="alert">
                Ingresá un email válido.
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
            [disabled]="isSubmitting()"
            class="flex w-full items-center justify-center rounded-full bg-primary px-6 py-4 text-kiosk-action text-on-primary transition-all duration-200 hover:bg-secondary disabled:opacity-60"
          >
            {{ isSubmitting() ? 'Enviando...' : 'Enviar link' }}
          </button>

          <a
            routerLink="/login"
            class="block text-center text-sm font-medium text-secondary underline-offset-4 transition-colors duration-200 hover:text-primary hover:underline"
          >
            Volver al inicio de sesión
          </a>
        </form>
      }
    </app-auth-shell>
  `,
})
export class ForgotPasswordComponent {
  readonly form: FormGroup;
  readonly isSubmitting = signal(false);
  readonly sent = signal(false);
  readonly successMessage = signal('');
  readonly errorMessage = signal('');

  private readonly authApi = inject(AuthApiService);

  constructor(fb: FormBuilder) {
    this.form = fb.nonNullable.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    this.authApi.forgotPassword(this.form.getRawValue()).subscribe({
      next: ({ message }) => {
        this.isSubmitting.set(false);
        // Mostramos el mensaje que devuelve el backend, que es idéntico exista o no
        // el email: no hay que distinguir los casos ni del lado del front.
        this.successMessage.set(message);
        this.sent.set(true);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          extractBackendErrorMessage(err, 'No se pudo enviar el email de recuperación')
        );
      },
    });
  }
}
