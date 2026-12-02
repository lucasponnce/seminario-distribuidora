import { Component, inject, signal } from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from "@angular/forms";
import { Router } from "@angular/router";

import { AuthApiService } from "../../../core/services/auth/auth.api.service";
import { extractErrorMessage } from "../../../core/utils/api-error.util";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const password = control.get("passwordNueva")?.value as string | undefined;
  const confirmPassword = control.get("confirmPassword")?.value as string | undefined;

  if (!password || !confirmPassword) {
    return null;
  }

  return password === confirmPassword ? null : { passwordsMismatch: true };
}

@Component({
  selector: "app-change-password",
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <section class="mx-auto max-w-xl space-y-6">
      <div>
        <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">
          Cambiar contraseña
        </h2>
        <p class="mt-1 text-sm text-[#4c4546]">
          Actualizá la contraseña de tu cuenta.
        </p>
      </div>

      @if (done()) {
        <div class="space-y-4 rounded-xl border border-[#e2e2e2] bg-white p-6 text-center shadow-sm sm:p-8">
          <span class="material-symbols-outlined text-5xl text-emerald-600">check_circle</span>
          <h3 class="text-xl font-semibold text-[#1b1b1b]">Contraseña actualizada</h3>
          <p class="text-sm text-[#4c4546]">
            La próxima vez que inicies sesión usá tu nueva contraseña.
          </p>
          <button
            type="button"
            (click)="volver()"
            class="inline-flex items-center justify-center rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
          >
            Volver al inicio
          </button>
        </div>
      } @else {
        <form
          [formGroup]="form"
          (ngSubmit)="onSubmit()"
          class="space-y-5 rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm sm:p-8"
        >
          <div>
            <label
              for="passwordActual"
              class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]"
            >
              Contraseña actual *
            </label>
            <input
              id="passwordActual"
              name="passwordActual"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="passwordActual"
              autocomplete="current-password"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="
                form.get('passwordActual')?.touched && form.get('passwordActual')?.invalid
                  ? '#ba1a1a'
                  : ''
              "
            />
            @if (form.get('passwordActual')?.touched && form.get('passwordActual')?.hasError('required')) {
              <p class="mt-1 text-xs font-medium text-[#ba1a1a]" role="alert">
                La contraseña actual es requerida.
              </p>
            }
          </div>

          <div>
            <label
              for="passwordNueva"
              class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]"
            >
              Nueva contraseña *
            </label>
            <input
              id="passwordNueva"
              name="passwordNueva"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="passwordNueva"
              autocomplete="new-password"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="
                form.get('passwordNueva')?.touched && form.get('passwordNueva')?.invalid
                  ? '#ba1a1a'
                  : ''
              "
            />
            @if (form.get('passwordNueva')?.touched && form.get('passwordNueva')?.hasError('required')) {
              <p class="mt-1 text-xs font-medium text-[#ba1a1a]" role="alert">
                La nueva contraseña es requerida.
              </p>
            }
            @if (form.get('passwordNueva')?.touched && form.get('passwordNueva')?.hasError('minlength')) {
              <p class="mt-1 text-xs font-medium text-[#ba1a1a]" role="alert">
                La contraseña debe tener al menos {{ minLength }} caracteres.
              </p>
            }
          </div>

          <div>
            <label
              for="confirmPassword"
              class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]"
            >
              Repetir nueva contraseña *
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="confirmPassword"
              autocomplete="new-password"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="
                form.get('confirmPassword')?.touched && form.get('confirmPassword')?.invalid
                  ? '#ba1a1a'
                  : ''
              "
            />
            @if (form.get('confirmPassword')?.touched && form.get('confirmPassword')?.hasError('required')) {
              <p class="mt-1 text-xs font-medium text-[#ba1a1a]" role="alert">
                Repetí la nueva contraseña.
              </p>
            }
            @if (form.get('confirmPassword')?.touched && form.get('confirmPassword')?.hasError('passwordsMismatch')) {
              <p class="mt-1 text-xs font-medium text-[#ba1a1a]" role="alert">
                Las contraseñas no coinciden.
              </p>
            }
          </div>

          <label class="flex items-center gap-2 text-xs text-[#4c4546]">
            <input
              type="checkbox"
              [checked]="showPassword()"
              (change)="showPassword.set(!showPassword())"
              class="h-4 w-4 rounded border-[#e2e2e2]"
            />
            Mostrar contraseñas
          </label>

          @if (errorMessage()) {
            <p class="text-sm font-medium text-[#ba1a1a]" role="alert">
              {{ errorMessage() }}
            </p>
          }

          <div class="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              (click)="volver()"
              class="rounded-lg border border-[#e2e2e2] px-5 py-2.5 text-sm font-semibold text-[#4c4546] transition hover:bg-[#f3f3f3]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="isSubmitting()"
              class="inline-flex items-center justify-center rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030] disabled:opacity-60"
            >
              {{ isSubmitting() ? 'Guardando...' : 'Guardar contraseña' }}
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class ChangePasswordComponent {
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly minLength = MIN_PASSWORD_LENGTH;
  readonly isSubmitting = signal(false);
  readonly done = signal(false);
  readonly errorMessage = signal("");
  readonly showPassword = signal(false);

  readonly form: FormGroup = this.fb.nonNullable.group(
    {
      passwordActual: [
        "",
        [Validators.required, Validators.maxLength(MAX_PASSWORD_LENGTH)],
      ],
      passwordNueva: [
        "",
        [
          Validators.required,
          Validators.minLength(MIN_PASSWORD_LENGTH),
          Validators.maxLength(MAX_PASSWORD_LENGTH),
        ],
      ],
      confirmPassword: ["", [Validators.required]],
    },
    { validators: passwordsMatch },
  );

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set("");

    const { passwordActual, passwordNueva } = this.form.getRawValue() as {
      passwordActual: string;
      passwordNueva: string;
      confirmPassword: string;
    };

    this.authApi.changePassword({ passwordActual, passwordNueva }).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.done.set(true);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          extractErrorMessage(err, "No se pudo cambiar la contraseña"),
        );
      },
    });
  }

  volver(): void {
    void this.router.navigateByUrl("/");
  }
}
