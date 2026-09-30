import { Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { Producto } from '../../core/models/producto.model';
import { Proveedor } from '../../core/models/proveedor.model';
import { CreateCompraPayload, TIPOS_COMPROBANTE_COMPRA } from '../../core/models/compra.model';
import { ProductsApiService } from '../../core/services/products/products.api.service';
import { ProvidersApiService } from '../../core/services/providers/providers.api.service';
import { CurrencyArsPipe } from '../shared/pipes/currency-ars.pipe';

@Component({
  selector: 'app-purchase-form',
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyArsPipe],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <h3 class="mb-6 text-xl font-semibold text-[#1b1b1b]">Nueva compra</h3>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="idProveedor" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Proveedor *
              </label>
              <select
                id="idProveedor"
                formControlName="idProveedor"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('idProveedor')?.touched && form.get('idProveedor')?.invalid) ? '#ba1a1a' : ''"
              >
                <option value="">Seleccionar...</option>
                @for (prov of proveedores(); track prov.idProveedor) {
                  <option [value]="prov.idProveedor">{{ prov.razonSocial }}</option>
                }
              </select>
              @if (form.get('idProveedor')?.touched && form.get('idProveedor')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
              }
            </div>

            <div>
              <label for="tipoComprobante" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Tipo de comprobante *
              </label>
              <select
                id="tipoComprobante"
                formControlName="tipoComprobante"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('tipoComprobante')?.touched && form.get('tipoComprobante')?.invalid) ? '#ba1a1a' : ''"
              >
                <option value="">Seleccionar...</option>
                @for (tipo of tiposComprobante; track tipo) {
                  <option [value]="tipo">{{ tipo }}</option>
                }
              </select>
              @if (form.get('tipoComprobante')?.touched && form.get('tipoComprobante')?.hasError('required')) {
                <p class="mt-1 text-xs text-[#ba1a1a]">Requerido.</p>
              }
            </div>

            <div>
              <label for="numeroComprobante" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Número de comprobante
              </label>
              <input
                id="numeroComprobante"
                formControlName="numeroComprobante"
                maxlength="20"
                placeholder="Opcional"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>

            <div>
              <label for="fechaHora" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Fecha
              </label>
              <input
                id="fechaHora"
                type="datetime-local"
                formControlName="fechaHora"
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </div>
          </div>

          <div class="border-t border-[#e2e2e2] pt-4">
            <div class="mb-3 flex items-center justify-between">
              <h4 class="text-sm font-semibold text-[#1b1b1b]">Detalle de productos</h4>
              <button
                type="button"
                (click)="agregarLinea()"
                class="inline-flex items-center gap-1 rounded-lg bg-[#000000] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#303030]"
              >
                <span class="material-symbols-outlined text-sm">add</span>
                Agregar producto
              </button>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full border-collapse text-left">
                <thead>
                  <tr class="bg-[#f3f3f3] text-[#4c4546]">
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Producto *</th>
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Cantidad *</th>
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Costo *</th>
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">N° lote *</th>
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Vencimiento *</th>
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Subtotal</th>
                    <th class="w-10 px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody class="text-sm text-[#1b1b1b]" formArrayName="detalles">
                  @for (linea of lineas.controls; track $index) {
                    <tr [formGroupName]="$index" class="border-t border-[#e2e2e2]">
                      <td class="px-3 py-2">
                        <select
                          formControlName="idProducto"
                          class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2 py-2 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                        >
                          <option value="">Seleccionar...</option>
                          @for (prod of productos(); track prod.idProducto) {
                            <option [value]="prod.idProducto">
                              {{ prod.codigoInterno }} — {{ prod.descripcion }}
                            </option>
                          }
                        </select>
                      </td>
                      <td class="px-3 py-2">
                        <input
                          type="number"
                          formControlName="cantidad"
                          min="1"
                          step="1"
                          class="w-20 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2 py-2 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                        />
                      </td>
                      <td class="px-3 py-2">
                        <input
                          type="number"
                          formControlName="precioCosto"
                          min="0"
                          step="0.01"
                          class="w-28 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2 py-2 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                        />
                      </td>
                      <td class="px-3 py-2">
                        <input
                          formControlName="numeroLote"
                          maxlength="50"
                          placeholder="LOTE-001"
                          class="w-28 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2 py-2 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                        />
                      </td>
                      <td class="px-3 py-2">
                        <input
                          type="date"
                          formControlName="fechaVencimiento"
                          class="w-36 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2 py-2 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                        />
                      </td>
                      <td class="px-3 py-2 text-right font-semibold" [class.text-[#4c4546]]="!subtotalLinea($index)">
                        {{ subtotalLinea($index) | currencyArs }}
                      </td>
                      <td class="px-3 py-2 text-center">
                        <button
                          type="button"
                          (click)="quitarLinea($index)"
                          class="rounded p-1 text-[#4c4546] transition hover:bg-[#ffebee] hover:text-[#ba1a1a]"
                          aria-label="Quitar producto"
                        >
                          <span class="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="mt-4 flex items-center justify-between border-t border-[#e2e2e2] pt-4">
              <p class="text-sm text-[#4c4546]">
                @if (lineas.length === 0) {
                  Agregá al menos un producto.
                }
              </p>
              <p class="text-base font-semibold text-[#1b1b1b]">
                Total estimado: <span class="text-[#000000]">{{ total | currencyArs }}</span>
              </p>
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
              [disabled]="form.invalid || isSaving"
              class="rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030] disabled:opacity-50"
            >
              {{ isSaving ? 'Guardando...' : 'Registrar compra' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class PurchaseFormComponent {
  @Output() save = new EventEmitter<CreateCompraPayload>();
  @Output() cancel = new EventEmitter<void>();
  @Output() registroOk = new EventEmitter<void>();

  readonly tiposComprobante = TIPOS_COMPROBANTE_COMPRA;

  form: FormGroup;
  isSaving = false;
  errorMessage = '';

  proveedores = signal<Proveedor[]>([]);
  productos = signal<Producto[]>([]);

  private readonly fb = inject(FormBuilder);
  private readonly providersApi = inject(ProvidersApiService);
  private readonly productsApi = inject(ProductsApiService);

  constructor() {
    this.form = this.fb.group({
      idProveedor: ['' as number | '', [Validators.required]],
      tipoComprobante: ['' as string, [Validators.required]],
      numeroComprobante: [''],
      fechaHora: [''],
      detalles: this.fb.array([]),
    });

    this.providersApi.getAll().subscribe((provs) => {
      this.proveedores.set(provs.filter((p) => p.activo));
    });

    this.productsApi.getAll().subscribe((prods) => {
      this.productos.set(prods.filter((p) => p.activo));
    });

    this.agregarLinea();
  }

  get lineas(): FormArray {
    return this.form.get('detalles') as FormArray;
  }

  agregarLinea(): void {
    this.lineas.push(
      this.fb.group({
        idProducto: ['' as number | '', [Validators.required]],
        cantidad: [1, [Validators.required, Validators.min(1)]],
        precioCosto: [0, [Validators.required, Validators.min(0)]],
        numeroLote: ['', [Validators.required, Validators.maxLength(50)]],
        fechaVencimiento: ['', [Validators.required]],
      }),
    );
  }

  quitarLinea(index: number): void {
    if (this.lineas.length === 1) {
      this.lineas.at(index).reset();
      return;
    }
    this.lineas.removeAt(index);
  }

  subtotalLinea(index: number): number {
    const linea = this.lineas.at(index);
    const cantidad = Number(linea.get('cantidad')?.value ?? 0);
    const precio = Number(linea.get('precioCosto')?.value ?? 0);
    return cantidad * precio;
  }

  get total(): number {
    return this.lineas.controls.reduce((acc, _, i) => acc + this.subtotalLinea(i), 0);
  }

  get isValid(): boolean {
    return this.form.valid && this.lineas.controls.every((l) => l.valid);
  }

  onSubmit(): void {
    if (!this.isValid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    const v = this.form.getRawValue();

    this.save.emit({
      idProveedor: Number(v.idProveedor),
      tipoComprobante: v.tipoComprobante,
      numeroComprobante: v.numeroComprobante?.trim() || undefined,
      fechaHora: v.fechaHora ? new Date(v.fechaHora).toISOString() : undefined,
      detalles: v.detalles.map((d: Record<string, number | string>) => ({
        idProducto: Number(d['idProducto']),
        cantidad: Number(d['cantidad']),
        precioCosto: Number(d['precioCosto']),
        numeroLote: String(d['numeroLote']).trim().toUpperCase(),
        fechaVencimiento: String(d['fechaVencimiento']),
      })),
    });
  }

  setSaving(value: boolean): void {
    this.isSaving = value;
  }

  setError(message: string | null): void {
    this.errorMessage = message ?? '';
  }

  onCancel(): void {
    this.cancel.emit();
  }
}