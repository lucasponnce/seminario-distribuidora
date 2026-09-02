import { Component, EventEmitter, Input, Output, OnChanges, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { Producto } from '../../core/models/producto.model';
import { Categoria } from '../../core/models/categoria.model';
import { CategoriesService } from '../categories/categories.service';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <h3 class="mb-6 text-xl font-semibold text-[#1b1b1b]">
          {{ producto ? 'Editar producto' : 'Nuevo producto' }}
        </h3>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Código interno *
              </label>
              <input
                formControlName="codigoInterno"
                maxlength="50"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('codigoInterno')?.touched && form.get('codigoInterno')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('codigoInterno')?.touched && form.get('codigoInterno')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
              }
            </div>

            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Código de barras
              </label>
              <input
                formControlName="codigoBarras"
                maxlength="50"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>
          </div>

          <div>
            <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
              Descripción *
            </label>
            <input
              formControlName="descripcion"
              maxlength="150"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="(form.get('descripcion')?.touched && form.get('descripcion')?.invalid) ? '#ba1a1a' : ''"
            />
            @if (form.get('descripcion')?.touched && form.get('descripcion')?.hasError('required')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
            }
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Categoría *
              </label>
              <select
                formControlName="idCategoria"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('idCategoria')?.touched && form.get('idCategoria')?.invalid) ? '#ba1a1a' : ''"
              >
                <option value="">Seleccionar...</option>
                @for (cat of categorias; track cat.idCategoria) {
                  <option [value]="cat.idCategoria">{{ cat.nombre }}</option>
                }
              </select>
              @if (form.get('idCategoria')?.touched && form.get('idCategoria')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
              }
            </div>

            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Unidad de medida
              </label>
              <select
                formControlName="unidadMedida"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              >
                <option value="">Seleccionar...</option>
                <option value="Unidad">Unidad</option>
                <option value="Litro">Litro</option>
                <option value="Mililitro">Mililitro</option>
                <option value="Kilogramo">Kilogramo</option>
                <option value="Gramo">Gramo</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-4">
            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Precio costo *
              </label>
              <input
                type="number"
                formControlName="precioCosto"
                min="0"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('precioCosto')?.touched && form.get('precioCosto')?.invalid) ? '#ba1a1a' : ''"
              />
            </div>

            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Precio venta *
              </label>
              <input
                type="number"
                formControlName="precioVenta"
                min="0"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('precioVenta')?.touched && form.get('precioVenta')?.invalid) ? '#ba1a1a' : ''"
              />
            </div>

            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Precio mayorista
              </label>
              <input
                type="number"
                formControlName="precioVentaMayorista"
                min="0"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>
          </div>

          <div class="grid grid-cols-3 gap-4">
            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Stock actual
              </label>
              <input
                type="number"
                formControlName="stockActual"
                min="0"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>

            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Stock mínimo
              </label>
              <input
                type="number"
                formControlName="stockMinimo"
                min="0"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>

            <div>
              <label class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Stock máximo
              </label>
              <input
                type="number"
                formControlName="stockMaximo"
                min="0"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>
          </div>

          <div class="flex items-center gap-3">
            <label class="relative inline-flex cursor-pointer items-center">
              <input type="checkbox" formControlName="activo" class="peer sr-only" />
              <div class="h-6 w-11 rounded-full bg-[#cfcfcf] transition peer-checked:bg-[#2e7d32]">
                <div class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition peer-checked:translate-x-5"></div>
              </div>
            </label>
            <span class="text-sm text-[#1b1b1b]">{{ form.get('activo')?.value ? 'Activo' : 'Inactivo' }}</span>
          </div>

          @if (errorMessage) {
            <p class="text-sm text-[#ba1a1a]">{{ errorMessage }}</p>
          }

          <div class="flex justify-end gap-3 border-t border-[#e2e2e2] pt-4">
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
              {{ producto ? 'Guardar cambios' : 'Crear producto' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ProductFormComponent implements OnChanges {
  @Input() producto: Producto | null = null;
  @Output() save = new EventEmitter<Omit<Producto, 'idProducto'>>();
  @Output() cancel = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly categoriesService = inject(CategoriesService);

  form: FormGroup;
  errorMessage = '';
  categorias: Categoria[] = [];

  constructor() {
    this.form = this.fb.group({
      codigoInterno: ['', [Validators.required, Validators.maxLength(50)]],
      codigoBarras: ['', [Validators.maxLength(50)]],
      descripcion: ['', [Validators.required, Validators.maxLength(150)]],
      idCategoria: ['', Validators.required],
      unidadMedida: [''],
      precioCosto: [0, [Validators.required, Validators.min(0)]],
      precioVenta: [0, [Validators.required, Validators.min(0)]],
      precioVentaMayorista: [0, [Validators.min(0)]],
      stockActual: [0, [Validators.min(0)]],
      stockMinimo: [0, [Validators.min(0)]],
      stockMaximo: [null as number | null],
      activo: [true],
    });

    this.categoriesService.getAll().subscribe((cats) => {
      this.categorias = cats.filter((c) => c.activo);
    });
  }

  ngOnChanges(): void {
    if (this.producto) {
      this.form.patchValue({
        codigoInterno: this.producto.codigoInterno,
        codigoBarras: this.producto.codigoBarras ?? '',
        descripcion: this.producto.descripcion,
        idCategoria: this.producto.idCategoria,
        unidadMedida: this.producto.unidadMedida ?? '',
        precioCosto: this.producto.precioCosto,
        precioVenta: this.producto.precioVenta,
        precioVentaMayorista: this.producto.precioVentaMayorista,
        stockActual: this.producto.stockActual,
        stockMinimo: this.producto.stockMinimo,
        stockMaximo: this.producto.stockMaximo,
        activo: this.producto.activo,
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.errorMessage = '';
    const v = this.form.getRawValue();
    this.save.emit({
      codigoInterno: v.codigoInterno.trim().toUpperCase(),
      codigoBarras: v.codigoBarras?.trim() || null,
      descripcion: v.descripcion.trim(),
      idCategoria: Number(v.idCategoria),
      unidadMedida: v.unidadMedida || null,
      precioCosto: Number(v.precioCosto),
      precioVenta: Number(v.precioVenta),
      precioVentaMayorista: Number(v.precioVentaMayorista),
      stockActual: Number(v.stockActual),
      stockMinimo: Number(v.stockMinimo),
      stockMaximo: v.stockMaximo != null ? Number(v.stockMaximo) : null,
      activo: v.activo,
    });
  }

  onCancel(): void {
    this.cancel.emit();
  }
}
