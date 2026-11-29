import { Component, EventEmitter, Input, Output, OnChanges } from "@angular/core";
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";

import {
  CreateUsuarioPayload,
  ROL_USUARIO_LABELS,
  ROLES_USUARIO,
  RolUsuario,
  UpdateUsuarioPayload,
  Usuario,
} from "../../core/models/usuario.model";

export type UserSubmitEvent =
  | { modo: "crear"; data: CreateUsuarioPayload }
  | { modo: "editar"; data: UpdateUsuarioPayload };

@Component({
  selector: "app-user-form",
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <h3 class="mb-6 text-xl font-semibold text-[#1b1b1b]">
          {{ usuario ? "Editar usuario" : "Nuevo usuario" }}
        </h3>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="nombre" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Nombre *
              </label>
              <input
                id="nombre"
                formControlName="nombre"
                maxlength="100"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('nombre')?.touched && form.get('nombre')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('nombre')?.touched && form.get('nombre')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">El nombre es requerido.</p>
              }
            </div>

            <div>
              <label for="apellido" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Apellido *
              </label>
              <input
                id="apellido"
                formControlName="apellido"
                maxlength="100"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('apellido')?.touched && form.get('apellido')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('apellido')?.touched && form.get('apellido')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">El apellido es requerido.</p>
              }
            </div>

            <div>
              <label for="username" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Username *
              </label>
              <input
                id="username"
                formControlName="username"
                maxlength="50"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('username')?.touched && form.get('username')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('username')?.touched && form.get('username')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">El username es requerido.</p>
              }
            </div>

            <div>
              <label for="email" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Email *
              </label>
              <input
                id="email"
                formControlName="email"
                maxlength="100"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('email')?.touched && form.get('email')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('email')?.touched && form.get('email')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">El email es requerido.</p>
              }
              @if (form.get('email')?.touched && form.get('email')?.hasError('email')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Ingrese un email válido.</p>
              }
            </div>

            @if (!usuario) {
              <div class="sm:col-span-2">
                <label for="password" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                  Contraseña *
                </label>
                <input
                  id="password"
                  type="password"
                  formControlName="password"
                  maxlength="72"
                  class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                  [style.border-color]="(form.get('password')?.touched && form.get('password')?.invalid) ? '#ba1a1a' : ''"
                />
                @if (form.get('password')?.touched && form.get('password')?.hasError('required')) {
                  <p class="mt-1 text-xs text-[#ba1a1a]">La contraseña es requerida.</p>
                }
                @if (form.get('password')?.touched && form.get('password')?.hasError('minlength')) {
                  <p class="mt-1 text-xs text-[#ba1a1a]">Debe tener al menos 8 caracteres.</p>
                }
              </div>
            }

            <div>
              <label for="telefono" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Teléfono
              </label>
              <input
                id="telefono"
                formControlName="telefono"
                maxlength="20"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('telefono')?.touched && form.get('telefono')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('telefono')?.touched && form.get('telefono')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">El teléfono es obligatorio para el Encargado de Stock.</p>
              }
            </div>

            <div>
              <label for="rol" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Rol *
              </label>
              <select
                id="rol"
                formControlName="rol"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              >
                @for (rol of rolOptions; track rol) {
                  <option [value]="rol">{{ rolLabel(rol) }}</option>
                }
              </select>
            </div>
          </div>

          @if (serverError) {
            <p class="text-sm text-[#ba1a1a]">{{ serverError }}</p>
          }

          <div class="flex justify-end gap-3 pt-2">
            <button
              type="button"
              (click)="onCancel()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="form.invalid"
              class="rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030] disabled:opacity-50"
            >
              {{ usuario ? "Guardar cambios" : "Crear usuario" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class UserFormComponent implements OnChanges {
  @Input() usuario: Usuario | null = null;
  @Input() serverError: string | null = null;
  @Output() save = new EventEmitter<UserSubmitEvent>();
  @Output() cancel = new EventEmitter<void>();

  readonly rolOptions: RolUsuario[] = [...ROLES_USUARIO];

  form: FormGroup;

  constructor(private readonly fb: FormBuilder) {
    this.form = this.fb.group({
      nombre: ["", [Validators.required, Validators.maxLength(100)]],
      apellido: ["", [Validators.required, Validators.maxLength(100)]],
      username: ["", [Validators.required, Validators.maxLength(50)]],
      email: ["", [Validators.required, Validators.maxLength(100), Validators.email]],
      password: ["", [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      telefono: [""],
      rol: ["VENDEDOR", [Validators.required]],
    });
    this.applyTelefonoValidators(this.form.get("rol")?.value);
    this.form.get("rol")?.valueChanges.subscribe((rol) => this.applyTelefonoValidators(rol));
  }

  private applyTelefonoValidators(rol: string | null): void {
    const ctrl = this.form.get("telefono");
    if (!ctrl) return;
    if (rol === "ENCARGADO_STOCK") {
      ctrl.setValidators([Validators.required]);
    } else {
      ctrl.clearValidators();
    }
    ctrl.updateValueAndValidity();
  }

  ngOnChanges(): void {
    if (this.usuario) {
      this.form.patchValue({
        nombre: this.usuario.nombre,
        apellido: this.usuario.apellido,
        username: this.usuario.username,
        email: this.usuario.email,
        rol: this.usuario.rol,
      });
      this.form.get("password")?.clearValidators();
      this.form.get("password")?.updateValueAndValidity();
    }
  }

  rolLabel(value: RolUsuario): string {
    return ROL_USUARIO_LABELS[value];
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const base = {
      nombre: value.nombre.trim(),
      apellido: value.apellido.trim(),
      username: value.username.trim(),
      email: value.email.trim(),
      rol: value.rol as RolUsuario,
      telefono: value.telefono?.trim() || null,
    };
    if (this.usuario) {
      this.save.emit({ modo: "editar", data: { ...base } });
    } else {
      this.save.emit({ modo: "crear", data: { ...base, password: value.password } });
    }
  }

  onCancel(): void {
    this.cancel.emit();
  }
}