import { Component, EventEmitter, Input, Output, OnChanges, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { Lote } from '../../core/models/lote.model';
import { Producto } from '../../core/models/producto.model';
import { ProductsApiService } from '../../core/services/products/products.api.service';

@Component({
  selector: 'app-lote-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <h3 class="mb-6 text-xl font-semibold text-[#1b1b1b]">
          {{ lote ? 'Editar lote' : 'Nuevo lote' }}
        </h3>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="idProducto" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
              Producto *
            </label>
            <select
              id="idProducto"
              formControlName="idProducto"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="(form.get('idProducto')?.touched && form.get('idProducto')?.invalid) ? '#ba1a1a' : ''"
            >
              <option value="">Seleccionar...</option>
              @for (prod of productos(); track prod.idProducto) {
                <option [value]="prod.idProducto">
                  {{ prod.codigoInterno }} — {{ prod.descripcion }}
                </option>
              }
            </select>
            @if (form.get('idProducto')?.touched && form.get('idProducto')?.hasError('required')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
            }
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="numeroLote" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Número de lote *
              </label>
              <input
                id="numeroLote"
                formControlName="numeroLote"
                maxlength="50"
                placeholder="Ej: LOTE-001"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('numeroLote')?.touched && form.get('numeroLote')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('numeroLote')?.touched && form.get('numeroLote')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
              }
            </div>

            <div>
              <label for="cantidad" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Cantidad *
              </label>
              <input
                id="cantidad"
                type="number"
                formControlName="cantidad"
                min="0"
                step="1"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('cantidad')?.touched && form.get('cantidad')?.invalid) ? '#ba1a1a' : ''"
              />
              @if (form.get('cantidad')?.touched && form.get('cantidad')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
              }
              @if (form.get('cantidad')?.touched && form.get('cantidad')?.hasError('min')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Debe ser mayor o igual a 0.</p>
              }
            </div>
          </div>

          <div>
            <label for="fechaVencimiento" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
              Fecha de vencimiento *
            </label>
            <input
              id="fechaVencimiento"
              type="date"
              formControlName="fechaVencimiento"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="(form.get('fechaVencimiento')?.touched && form.get('fechaVencimiento')?.invalid) ? '#ba1a1a' : ''"
            />
            @if (form.get('fechaVencimiento')?.touched && form.get('fechaVencimiento')?.hasError('required')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
            }
          </div>

          @if (lote) {
            <div class="flex items-center gap-3">
              <label class="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" formControlName="activo" class="peer sr-only" />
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
              {{ lote ? 'Guardar cambios' : 'Crear lote' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class LoteFormComponent implements OnChanges {
  @Input() lote: Lote | null = null;
  @Input() serverError: string | null = null;
  @Output() save = new EventEmitter<Omit<Lote, 'idLote' | 'fechaAlta' | 'producto'>>();
  @Output() cancel = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly productsApi = inject(ProductsApiService);

  form: FormGroup;
  errorMessage = '';
  productos = signal<Producto[]>([]);

  constructor() {
    this.form = this.fb.group({
      idProducto: ['' as number | '', [Validators.required]],
      numeroLote: ['', [Validators.required, Validators.maxLength(50)]],
      cantidad: [0, [Validators.required, Validators.min(0)]],
      fechaVencimiento: ['', [Validators.required]],
      activo: [true],
    });

    this.productsApi.getAll().subscribe((prods) => {
      this.productos.set(prods.filter((p) => p.activo));
    });
  }

  ngOnChanges(): void {
    if (this.lote) {
      this.form.patchValue({
        idProducto: this.lote.idProducto,
        numeroLote: this.lote.numeroLote,
        cantidad: this.lote.cantidad,
        fechaVencimiento: this.toDateInputValue(this.lote.fechaVencimiento),
        activo: this.lote.activo,
      });
    }
  }

  private toDateInputValue(value: string): string {
    if (!value) return '';
    return value.slice(0, 10);
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.errorMessage = '';
    const v = this.form.getRawValue();
    this.save.emit({
      idProducto: Number(v.idProducto),
      numeroLote: v.numeroLote.trim().toUpperCase(),
      cantidad: Number(v.cantidad),
      fechaVencimiento: v.fechaVencimiento,
      activo: this.lote ? v.activo : true,
    });
  }

  onCancel(): void {
    this.cancel.emit();
  }
}