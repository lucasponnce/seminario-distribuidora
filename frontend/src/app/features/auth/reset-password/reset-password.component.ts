import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthApiService } from '../../../core/services/auth/auth.api.service';
import { extractBackendErrorMessage } from '../../../core/services/auth/auth-error.util';
import { AuthShellComponent } from '../auth-shell.component';

/** El DTO del backend exige min 8 / max 72; los mismos límites van en el form. */
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value as string | undefined;
  const confirmPassword = control.get('confirmPassword')?.value as string | undefined;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordsMismatch: true };
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthShellComponent],
  template: `
    <app-auth-shell>
      @if (done()) {
        <div class="space-y-4 text-center">
          <span class="material-symbols-outlined text-5xl text-success">check_circle</span>
          <h2 class="text-h3 font-bold text-on-surface">Contraseña actualizada</h2>
          <p class="text-body-md text-on-surface-variant">
            Ya podés iniciar sesión con tu nueva contraseña.
          </p>
          <a
            routerLink="/login"
            class="flex w-full items-center justify-center rounded-full bg-primary px-6 py-4 text-kiosk-action text-on-primary transition-all duration-200 hover:bg-secondary"
          >
            Iniciar sesión
          </a>
        </div>
      } @else if (hasToken()) {
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          <div class="text-center">
            <h2 class="text-h3 font-bold text-on-surface">Elegí tu nueva contraseña</h2>
            <p class="mt-1 text-body-md text-on-surface-variant">
              Mínimo {{ minLength }} caracteres.
            </p>
          </div>

          <div>
            <label for="password" class="mb-2 block text-label-caps font-bold uppercase tracking-wider text-primary">
              Nueva contraseña
            </label>
            <div class="relative">
              <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">lock</span>
              <input
                id="password"
                name="password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                autocomplete="new-password"
                class="w-full rounded-lg border border-outline-variant bg-surface py-3 pl-10 pr-10 text-body-lg text-on-surface outline-none transition-colors duration-200 focus:border-primary focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant transition hover:text-on-background"
              >
                <span class="material-symbols-outlined">{{ showPassword() ? 'visibility_off' : 'visibility' }}</span>
              </button>
            </div>
            @if (form.get('password')?.touched && form.get('password')?.hasError('required')) {
              <p class="mt-1 text-sm font-medium text-[#ba1a1a]" role="alert">
                La contraseña es requerida.
              </p>
            }
            @if (form.get('password')?.touched && form.get('password')?.hasError('minlength')) {
              <p class="mt-1 text-sm font-medium text-[#ba1a1a]" role="alert">
                La contraseña debe tener al menos {{ minLength }} caracteres.
              </p>
            }
          </div>

          <div>
            <label for="confirmPassword" class="mb-2 block text-label-caps font-bold uppercase tracking-wider text-primary">
              Repetir contraseña
            </label>
            <div class="relative">
              <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">lock</span>
              <input
                id="confirmPassword"
                name="confirmPassword"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="confirmPassword"
                autocomplete="new-password"
                class="w-full rounded-lg border border-outline-variant bg-surface py-3 pl-10 pr-4 text-body-lg text-on-surface outline-none transition-colors duration-200 focus:border-primary focus:ring-2 focus:ring-primary"
              />
            </div>
            @if (form.get('confirmPassword')?.touched && form.get('confirmPassword')?.hasError('required')) {
              <p class="mt-1 text-sm font-medium text-[#ba1a1a]" role="alert">
                Repetí la contraseña.
              </p>
            }
            @if (form.get('confirmPassword')?.touched && form.get('confirmPassword')?.hasError('passwordsMismatch')) {
              <p class="mt-1 text-sm font-medium text-[#ba1a1a]" role="alert">
                Las contraseñas no coinciden.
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
            {{ isSubmitting() ? 'Guardando...' : 'Guardar contraseña' }}
          </button>
        </form>
      } @else {
        <div class="space-y-4 text-center">
          <span class="material-symbols-outlined text-5xl text-[#ba1a1a]">link_off</span>
          <h2 class="text-h3 font-bold text-on-surface">Link inválido</h2>
          <p class="text-body-md text-on-surface-variant">
            El enlace de recuperación no es válido. Volvé a solicitar uno desde la
            pantalla de inicio de sesión.
          </p>
          <a
            routerLink="/forgot-password"
            class="flex w-full items-center justify-center rounded-full bg-primary px-6 py-4 text-kiosk-action text-on-primary transition-all duration-200 hover:bg-secondary"
          >
            Pedir un nuevo link
          </a>
        </div>
      }
    </app-auth-shell>
  `,
})
export class ResetPasswordComponent {
  readonly form: FormGroup;
  readonly minLength = MIN_PASSWORD_LENGTH;

  readonly isSubmitting = signal(false);
  readonly done = signal(false);
  readonly errorMessage = signal('');
  readonly showPassword = signal(false);

  private readonly authApi = inject(AuthApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // El link del mail entra acá: /reset-password?token=<uuid>
  private readonly token = this.route.snapshot.queryParamMap.get('token')?.trim() ?? '';

  constructor(fb: FormBuilder) {
    this.form = fb.nonNullable.group(
      {
        password: [
          '',
          [
            Validators.required,
            Validators.minLength(MIN_PASSWORD_LENGTH),
            Validators.maxLength(MAX_PASSWORD_LENGTH),
          ],
        ],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: passwordsMatch }
    );
  }

  hasToken(): boolean {
    return this.token.length > 0;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    // `confirmPassword` es sólo de la UI: el backend sólo recibe `token` y `password`.
    const { password } = this.form.getRawValue() as { password: string; confirmPassword: string };

    this.authApi.resetPassword({ token: this.token, password }).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.done.set(true);
        // El token ya se consumió server-side. Lo sacamos de la URL para que un F5
        // no reintente un token vencido.
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {},
          replaceUrl: true,
        });
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          extractBackendErrorMessage(err, 'No se pudo actualizar la contraseña')
        );
      },
    });
  }
}
