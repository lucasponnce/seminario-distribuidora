import { ChangeDetectorRef, Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import { Producto } from '../../core/models/producto.model';
import { Lote } from '../../core/models/lote.model';
import { CreateAjusteStockPayload } from '../../core/models/stock.model';
import { ProductsApiService } from '../../core/services/products/products.api.service';
import { LotesApiService } from '../../core/services/lotes/lotes.api.service';

function deltaValidator(control: AbstractControl): ValidationErrors | null {
  const raw = control.value;
  if (raw === '' || raw === null || raw === undefined) return null; // required se encarga
  const value = Number(raw);
  if (!Number.isInteger(value)) return { entero: true };
  if (value === 0) return { cero: true };
  return null;
}

function motivoObligatorioValidator(control: AbstractControl): ValidationErrors | null {
  const raw = control.value;
  if (raw === null || raw === undefined) return { required: true };
  if (typeof raw === 'string' && raw.trim() === '') return { required: true };
  return null;
}

@Component({
  selector: 'app-adjust-form',
  standalone: true,
  imports: [ReactiveFormsModule, NgClass],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <h3 class="mb-1 text-xl font-semibold text-[#1b1b1b]">Ajustar stock</h3>
        <p class="mb-6 text-sm text-[#4c4546]">
          Registre la variación manual y el motivo obligatorio. El stock anterior y
          nuevo se calculan automáticamente.
        </p>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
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
            @if (productoSeleccionado; as prod) {
              <p class="mt-1 text-[11px] text-[#7e7576]">
                Disponible: <span class="font-semibold">{{ prod.stockDisponible }}</span>
                · Total: <span class="font-semibold">{{ prod.stockActual }}</span>
                · Mínimo: {{ prod.stockMinimo }}
                @if (prod.stockMaximo !== null) {
                  · Máximo: {{ prod.stockMaximo }}
                }
              </p>
            }
            @if (form.get('idProducto')?.touched && form.get('idProducto')?.hasError('required')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
            }
          </div>

          <div>
            <label for="idLote" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
              Lote *
            </label>
            <select
              id="idLote"
              formControlName="idLote"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="(form.get('idLote')?.touched && form.get('idLote')?.invalid) ? '#ba1a1a' : ''"
            >
              <option value="">Seleccionar...</option>
              @for (lote of lotesDelProducto; track lote.idLote) {
                <option [value]="lote.idLote">
                  {{ lote.numeroLote }} — vence {{ lote.fechaVencimiento }} (cant: {{ lote.cantidad }})
                </option>
              }
            </select>
            @if (form.get('idLote')?.touched && form.get('idLote')?.hasError('required')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
            }
          </div>

          <div>
            <label for="cantidad" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
              Cantidad a ajustar *
            </label>
            <input
              id="cantidad"
              type="number"
              step="1"
              formControlName="cantidad"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="(form.get('cantidad')?.touched && form.get('cantidad')?.invalid) ? '#ba1a1a' : ''"
            />
            <p class="mt-1 text-[11px] text-[#7e7576]">
              Positivo ingresa stock · Negativo egresa stock · No puede ser 0.
            </p>
            @if (form.get('cantidad')?.touched && form.get('cantidad')?.hasError('required')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
            }
            @if (form.get('cantidad')?.touched && form.get('cantidad')?.hasError('cero')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">El ajuste no puede ser 0.</p>
            }
            @if (form.get('cantidad')?.touched && form.get('cantidad')?.hasError('entero')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">Debe ser un número entero.</p>
            }
            @if (stockResultante !== null) {
              <p
                class="mt-1 text-[11px] font-semibold"
                [ngClass]="stockResultante < 0 ? 'text-[#ba1a1a]' : 'text-[#2e7d32]'"
              >
                Stock resultante: {{ stockResultante }}
                @if (stockResultante < 0) {
                  — el backend rechazará el ajuste (stock no puede ser negativo).
                }
              </p>
            }
          </div>

          <div>
            <label for="motivo" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
              Motivo *
            </label>
            <textarea
              id="motivo"
              formControlName="motivo"
              rows="3"
              maxlength="300"
              class="w-full resize-none rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="(form.get('motivo')?.touched && form.get('motivo')?.invalid) ? '#ba1a1a' : ''"
              placeholder="Ej.: Regularización según conteo físico de depósito"
            ></textarea>
            <div class="mt-1 flex justify-between">
              @if (form.get('motivo')?.touched && form.get('motivo')?.hasError('required')) {
                <p class="text-xs text-[#ba1a1a]">El motivo es obligatorio.</p>
              } @else {
                <span></span>
              }
              <span class="text-[11px] text-[#7e7576]">{{ motivoLength }}/300</span>
            </div>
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
              [disabled]="form.invalid || isSaving || (stockResultante !== null && stockResultante < 0)"
              class="rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030] disabled:opacity-50"
            >
              {{ isSaving ? 'Aplicando...' : 'Registrar ajuste' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class AdjustFormComponent {
  @Output() save = new EventEmitter<CreateAjusteStockPayload>();
  @Output() cancel = new EventEmitter<void>();

  form: FormGroup;
  isSaving = false;
  errorMessage = '';

  productos = signal<Producto[]>([]);
  lotes = signal<Lote[]>([]);

  private readonly fb = inject(FormBuilder);
  private readonly productsApi = inject(ProductsApiService);
  private readonly lotesApi = inject(LotesApiService);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor() {
    this.form = this.fb.group({
      idProducto: ['' as number | '', [Validators.required]],
      idLote: ['' as number | '', [Validators.required]],
      cantidad: [null as number | null, [Validators.required, deltaValidator]],
      motivo: ['', [Validators.required, motivoObligatorioValidator, Validators.maxLength(300)]],
    });

    this.productsApi.getAll().subscribe({
      next: (prods) => this.productos.set(prods.filter((p) => p.activo)),
      error: () => this.setError('No se pudieron cargar los productos.'),
    });

    this.lotesApi.getAll().subscribe({
      next: (lotes) => this.lotes.set(lotes.filter((l) => l.activo)),
      error: () => this.setError('No se pudieron cargar los lotes.'),
    });
  }

  get productoSeleccionado(): Producto | null {
    const id = Number(this.form.get('idProducto')?.value);
    if (!id) return null;
    return this.productos().find((p) => p.idProducto === id) ?? null;
  }

  get lotesDelProducto(): Lote[] {
    const id = Number(this.form.get('idProducto')?.value);
    if (!id) return [];
    return this.lotes().filter((l) => l.idProducto === id);
  }

  get stockResultante(): number | null {
    const producto = this.productoSeleccionado;
    const delta = Number(this.form.get('cantidad')?.value);
    if (!producto || this.form.get('cantidad')?.value === null || this.form.get('cantidad')?.value === '') {
      return null;
    }
    if (Number.isNaN(delta)) return null;
    return producto.stockActual + delta;
  }

  get motivoLength(): number {
    return (this.form.get('motivo')?.value ?? '').length;
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    const motivoControl = this.form.get('motivo');
    // El motivo sólo con espacios no es válido (RN-05); el backend también lo rechaza
    const motivo = String(motivoControl?.value ?? '').trim();
    if (this.form.invalid || !motivo) {
      if (motivoControl && motivo === '') {
        motivoControl.setErrors({ ...(motivoControl.errors || {}), required: true });
        motivoControl.markAsTouched();
      }
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    const v = this.form.getRawValue();

    this.save.emit({
      idProducto: Number(v.idProducto),
      idLote: Number(v.idLote),
      cantidad: Number(v.cantidad),
      motivo,
    });
  }

  setSaving(value: boolean): void {
    this.isSaving = value;
    this.cdr.markForCheck();
  }

  setError(message: string | null): void {
    this.errorMessage = message ?? '';
    this.cdr.markForCheck();
  }

  resetState(): void {
    this.isSaving = false;
    this.errorMessage = '';
    this.cdr.markForCheck();
  }

  markError(message: string | null): void {
    this.isSaving = false;
    this.errorMessage = message ?? 'No se pudo registrar el ajuste.';
    this.cdr.markForCheck();
  }

  onCancel(): void {
    this.isSaving = false;
    this.errorMessage = '';
    this.cdr.markForCheck();
    this.cancel.emit();
  }
}
