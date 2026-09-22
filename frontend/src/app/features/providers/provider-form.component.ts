import { Component, EventEmitter, Input, Output, OnChanges } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { Proveedor, CondicionIvaProveedor } from '../../core/models/proveedor.model';

@Component({
  selector: 'app-provider-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <h3 class="mb-6 text-xl font-semibold text-[#1b1b1b]">
          {{ proveedor ? 'Editar proveedor' : 'Nuevo proveedor' }}
        </h3>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label for="razonSocial" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Razón social *
              </label>
              <input
                id="razonSocial"
                formControlName="razonSocial"
                maxlength="150"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('razonSocial')?.touched && form.get('razonSocial')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('razonSocial')?.touched && form.get('razonSocial')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">La razón social es requerida.</p>
              }
            </div>

            <div>
              <label for="cuit" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                CUIT *
              </label>
              <input
                id="cuit"
                formControlName="cuit"
                maxlength="11"
                inputmode="numeric"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('cuit')?.touched && form.get('cuit')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('cuit')?.touched && form.get('cuit')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">El CUIT es requerido.</p>
              }
              @if (form.get('cuit')?.touched && form.get('cuit')?.hasError('pattern')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Debe tener 11 dígitos.</p>
              }
            </div>

            <div>
              <label for="condicionIva" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Condición IVA *
              </label>
              <select
                id="condicionIva"
                formControlName="condicionIva"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              >
                @for (cond of condicionIvaOptions; track cond) {
                  <option [value]="cond">{{ condicionIvaLabel(cond) }}</option>
                }
              </select>
            </div>

            <div>
              <label for="email" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Email
              </label>
              <input
                id="email"
                formControlName="email"
                maxlength="100"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('email')?.touched && form.get('email')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('email')?.touched && form.get('email')?.hasError('email')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Ingrese un email válido.</p>
              }
            </div>

            <div>
              <label for="telefono" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Teléfono
              </label>
              <input
                id="telefono"
                formControlName="telefono"
                maxlength="20"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>

            <div class="sm:col-span-2">
              <label for="direccion" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Dirección
              </label>
              <input
                id="direccion"
                formControlName="direccion"
                maxlength="200"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>
          </div>

          @if (proveedor) {
          <div class="flex items-center gap-3">
            <label class="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                formControlName="activo"
                class="peer sr-only"
              />
              <div class="h-6 w-11 rounded-full bg-[#cfcfcf] transition peer-checked:bg-[#2e7d32]">
                <div class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition peer-checked:translate-x-5"></div>
              </div>
            </label>
            <span class="text-sm text-[#1b1b1b]">{{ form.get('activo')?.value ? 'Activo' : 'Inactivo' }}</span>
          </div>
        }

          @if (serverError || errorMessage) {
            <p class="text-sm text-[#ba1a1a]">{{ serverError || errorMessage }}</p>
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
              {{ proveedor ? 'Guardar cambios' : 'Crear proveedor' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ProviderFormComponent implements OnChanges {
  @Input() proveedor: Proveedor | null = null;
  @Input() serverError: string | null = null;
  @Output() save = new EventEmitter<Omit<Proveedor, 'idProveedor'>>();
  @Output() cancel = new EventEmitter<void>();

  readonly condicionIvaOptions: CondicionIvaProveedor[] = [
    'RESPONSABLE_INSCRIPTO',
    'MONOTRIBUTISTA',
    'EXENTO',
  ];

  form: FormGroup;
  errorMessage = '';

  constructor(private readonly fb: FormBuilder) {
    this.form = this.fb.group({
      razonSocial: ['', [Validators.required, Validators.maxLength(150)]],
      cuit: ['', [Validators.required, Validators.pattern(/^\d{11}$/)]],
      condicionIva: ['RESPONSABLE_INSCRIPTO', [Validators.required]],
      email: ['', [Validators.maxLength(100), Validators.email]],
      telefono: ['', [Validators.maxLength(20)]],
      direccion: ['', [Validators.maxLength(200)]],
      activo: [true],
    });
  }

  ngOnChanges(): void {
    if (this.proveedor) {
      this.form.patchValue({
        razonSocial: this.proveedor.razonSocial,
        cuit: this.proveedor.cuit,
        condicionIva: this.proveedor.condicionIva,
        email: this.proveedor.email ?? '',
        telefono: this.proveedor.telefono ?? '',
        direccion: this.proveedor.direccion ?? '',
        activo: this.proveedor.activo,
      });
    }
  }

  condicionIvaLabel(value: CondicionIvaProveedor): string {
    const labels: Record<CondicionIvaProveedor, string> = {
      RESPONSABLE_INSCRIPTO: 'Responsable Inscripto',
      MONOTRIBUTISTA: 'Monotributista',
      EXENTO: 'Exento',
    };
    return labels[value];
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.errorMessage = '';
    const value = this.form.getRawValue();
    this.save.emit({
      razonSocial: value.razonSocial.trim().toUpperCase(),
      cuit: value.cuit.trim(),
      condicionIva: value.condicionIva,
      email: value.email?.trim() || null,
      telefono: value.telefono?.trim() || null,
      direccion: value.direccion?.trim() || null,
      activo: this.proveedor ? value.activo : true,
    });
  }

  onCancel(): void {
    this.cancel.emit();
  }

  setError(msg: string): void {
    this.errorMessage = msg;
  }
}
