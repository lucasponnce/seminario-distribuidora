import { Component, EventEmitter, Input, Output, OnChanges } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { Categoria } from '../../core/models/categoria.model';

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="w-full max-w-md rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <h3 class="mb-6 text-xl font-semibold text-[#1b1b1b]">
          {{ categoria ? 'Editar categoría' : 'Nueva categoría' }}
        </h3>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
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
              <p class="mt-1 text-xs text-[#ba1a1a]">
                El nombre es requerido.
              </p>
            }
            @if (form.get('nombre')?.touched && form.get('nombre')?.hasError('maxlength')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">
                Máximo 100 caracteres.
              </p>
            }
          </div>

          <div>
            <label for="descripcion" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
              Descripción *
            </label>
            <textarea
              id="descripcion"
              formControlName="descripcion"
              maxlength="200"
              rows="3"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="(form.get('descripcion')?.touched && form.get('descripcion')?.invalid) ? '#ba1a1a' : ''"
            ></textarea>
            @if (form.get('descripcion')?.touched && form.get('descripcion')?.hasError('required')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">
                La descripción es requerida.
              </p>
            }
            @if (form.get('descripcion')?.touched && form.get('descripcion')?.hasError('maxlength')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">
                Máximo 200 caracteres.
              </p>
            }
            <p class="mt-1 text-xs text-[#4c4546]">
              {{ form.get('descripcion')?.value?.length || 0 }} / 200
            </p>
          </div>

          @if (categoria) {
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
              {{ categoria ? 'Guardar cambios' : 'Crear categoría' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class CategoryFormComponent implements OnChanges {
  @Input() categoria: Categoria | null = null;
  @Input() serverError: string | null = null;
  @Output() save = new EventEmitter<Omit<Categoria, 'idCategoria'>>();
  @Output() cancel = new EventEmitter<void>();

  form: FormGroup;
  errorMessage = '';

  constructor(private readonly fb: FormBuilder) {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      descripcion: ['', [Validators.required, Validators.maxLength(200)]],
      activo: [true],
    });
  }

  ngOnChanges(): void {
    if (this.categoria) {
      this.form.patchValue({
        nombre: this.categoria.nombre,
        descripcion: this.categoria.descripcion ?? '',
        activo: this.categoria.activo,
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.errorMessage = '';
    const value = this.form.getRawValue();
    this.save.emit({
      nombre: value.nombre.trim().toUpperCase(),
      descripcion: value.descripcion.trim(),
      activo: this.categoria ? value.activo : true,
    });
  }

  onCancel(): void {
    this.cancel.emit();
  }

  setError(msg: string): void {
    this.errorMessage = msg;
  }
}
