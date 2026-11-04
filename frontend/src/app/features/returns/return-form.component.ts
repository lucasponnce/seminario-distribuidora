import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  CreateDevolucionPayload,
  Devolucion,
} from '../../core/models/devolucion.model';
import { Producto } from '../../core/models/producto.model';
import { Venta } from '../../core/models/venta.model';
import { ReturnsApiService } from '../../core/services/returns/returns.api.service';
import { SalesApiService } from '../../core/services/sales/sales.api.service';

@Component({
  selector: 'app-return-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <h3 class="mb-6 text-xl font-semibold text-[#1b1b1b]">
          {{ isEdit ? 'Editar devolución #' + devolucion?.idDevolucion : 'Nueva devolución' }}
        </h3>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
          <div class="grid grid-cols-1 gap-4">
            <div>
              <label for="idVenta" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Venta *
              </label>
              @if (isEdit) {
                <div class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm font-medium text-[#1b1b1b]">
                  #{{ devolucion?.idVenta }} · {{ devolucion?.venta?.numeroComprobante ?? selectedSale?.numeroComprobante }} · {{ devolucion?.venta?.cliente?.razonSocial ?? selectedSale?.cliente?.razonSocial }}
                </div>
              } @else {
                <select
                  id="idVenta"
                  formControlName="idVenta"
                  (change)="onSaleChange($any($event.target).value)"
                  class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000] disabled:cursor-not-allowed disabled:opacity-70"
                  [style.border-color]="(form.get('idVenta')?.touched && form.get('idVenta')?.invalid) ? '#ba1a1a' : ''"
                >
                  <option value="">Seleccionar...</option>
                  @for (venta of ventas(); track venta.idVenta) {
                    <option [value]="venta.idVenta">
                      #{{ venta.idVenta }} · {{ venta.numeroComprobante }} · {{ venta.cliente?.razonSocial ?? 'Cliente #' + venta.idCliente }}
                    </option>
                  }
                </select>
                @if (form.get('idVenta')?.touched && form.get('idVenta')?.hasError('required')) {
                  <p class="mt-1 text-xs text-[#ba1a1a]">Seleccioná la venta asociada a la devolución.</p>
                }
                <p class="mt-1 text-xs text-[#7e7576]">Solo se listan ventas confirmadas o entregadas.</p>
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
                placeholder="Indicá el motivo de la devolución..."
                class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
                [style.border-color]="(form.get('motivo')?.touched && form.get('motivo')?.invalid) ? '#ba1a1a' : ''"
              ></textarea>
              <div class="mt-1 flex justify-between">
                @if (form.get('motivo')?.touched && (form.get('motivo')?.hasError('required') || form.get('motivo')?.hasError('pattern'))) {
                  <p class="text-xs text-[#ba1a1a]">El motivo es obligatorio.</p>
                } @else {
                  <span></span>
                }
                <span class="text-[11px] text-[#7e7576]">{{ form.get('motivo')?.value?.length ?? 0 }}/300</span>
              </div>
            </div>
          </div>

          <div class="border-t border-[#e2e2e2] pt-4">
            <div class="mb-3 flex items-center justify-between">
              <h4 class="text-sm font-semibold text-[#1b1b1b]">Productos a devolver</h4>
              @if (loadingReturns()) {
                <span class="text-xs text-[#7e7576]">Cargando devoluciones previas...</span>
              }
            </div>

            @if (!selectedSale) {
              <p class="rounded-lg bg-[#f3f3f3] px-4 py-6 text-center text-sm text-[#4c4546]">
                Seleccioná una venta para ver los productos disponibles para devolver.
              </p>
            } @else if (!lineas.length) {
              <p class="rounded-lg bg-[#f3f3f3] px-4 py-6 text-center text-sm text-[#4c4546]">
                La venta seleccionada no tiene productos.
              </p>
            } @else {
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left">
                  <thead>
                    <tr class="bg-[#f3f3f3] text-[#4c4546]">
                      <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                      <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Vendida</th>
                      <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Ya devuelta</th>
                      <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Disponible</th>
                      <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">A devolver *</th>
                    </tr>
                  </thead>
                  <tbody class="text-sm text-[#1b1b1b]" formArrayName="detalles">
                    @for (linea of lineas.controls; track $index) {
                      <tr [formGroupName]="$index" class="border-t border-[#e2e2e2]">
                        <td class="px-3 py-2">
                          <div class="font-medium">{{ productoLinea($index)?.descripcion ?? 'Producto #' + idProductoLinea($index) }}</div>
                          <div class="font-mono text-xs text-[#7e7576]">{{ productoLinea($index)?.codigoInterno }}</div>
                        </td>
                        <td class="px-3 py-2 text-right">{{ vendidaProducto(idProductoLinea($index)) }}</td>
                        <td class="px-3 py-2 text-right">{{ devueltaProducto(idProductoLinea($index)) }}</td>
                        <td class="px-3 py-2 text-right font-semibold">{{ disponibleProducto(idProductoLinea($index)) }}</td>
                        <td class="px-3 py-2 text-right">
                          <input
                            type="number"
                            formControlName="cantidad"
                            min="0"
                            step="1"
                            [max]="disponibleProducto(idProductoLinea($index))"
                            [disabled]="disponibleProducto(idProductoLinea($index)) <= 0"
                            class="w-24 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2 py-2 text-right text-sm text-[#1b1b1b] outline-none focus:border-[#000000] disabled:cursor-not-allowed disabled:opacity-50"
                          />
                          @if (linea.get('cantidad')?.touched && linea.get('cantidad')?.hasError('max')) {
                            <p class="mt-1 text-[11px] text-[#ba1a1a]">Supera el disponible ({{ disponibleProducto(idProductoLinea($index)) }}).</p>
                          } @else if (linea.get('cantidad')?.touched && linea.get('cantidad')?.hasError('min')) {
                            <p class="mt-1 text-[11px] text-[#ba1a1a]">No puede ser negativo.</p>
                          } @else if (linea.get('cantidad')?.touched && linea.get('cantidad')?.hasError('pattern')) {
                            <p class="mt-1 text-[11px] text-[#ba1a1a]">Ingresá un número entero.</p>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <p class="mt-2 text-[11px] text-[#7e7576]">
                Las cantidades ya devueltas no incluyen las devoluciones rechazadas.
              </p>
            }
          </div>

          @if (errorMessage()) {
            <p class="text-sm text-[#ba1a1a]">{{ errorMessage() }}</p>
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
              [disabled]="form.invalid || totalUnidades === 0 || isSaving()"
              class="rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030] disabled:opacity-50"
            >
              {{ isSaving() ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Registrar devolución' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ReturnFormComponent implements OnInit {
  @Input() devolucion: Devolucion | null = null;
  @Output() save = new EventEmitter<CreateDevolucionPayload>();
  @Output() cancel = new EventEmitter<void>();

  form: FormGroup;
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  readonly ventas = signal<Venta[]>([]);
  readonly returnsForSale = signal<Devolucion[]>([]);
  readonly loadingReturns = signal(false);

  private readonly fb = inject(FormBuilder);
  private readonly salesApi = inject(SalesApiService);
  private readonly returnsApi = inject(ReturnsApiService);

  constructor() {
    this.form = this.fb.group({
      idVenta: ['' as number | '', [Validators.required]],
      motivo: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(300)]],
      detalles: this.fb.array([]),
    });
  }

  get isEdit(): boolean {
    return this.devolucion !== null;
  }

  get lineas(): FormArray {
    return this.form.get('detalles') as FormArray;
  }

  get selectedSale(): Venta | undefined {
    const idVenta = Number(this.form.get('idVenta')?.value);
    if (!idVenta) return undefined;
    return this.ventas().find((venta) => venta.idVenta === idVenta);
  }

  get totalUnidades(): number {
    return this.lineas.controls.reduce(
      (total, control) => total + Number(control.get('cantidad')?.value ?? 0),
      0,
    );
  }

  ngOnInit(): void {
    this.salesApi.getAll().subscribe({
      next: (ventas) => {
        const ventasOrdenadas = ventas
          .filter((v) => v.estado === 'CONFIRMADA' || v.estado === 'ENTREGADA' || v.idVenta === this.devolucion?.idVenta)
          .sort((a, b) => b.idVenta - a.idVenta);

        this.ventas.set(ventasOrdenadas);

        if (this.devolucion) {
          this.setupEdit(this.devolucion);
        }
      },
      error: () => {
        this.errorMessage.set('No se pudieron cargar las ventas.');
      },
    });
  }

  onSaleChange(value: number | string): void {
    if (this.isEdit) return;

    const idVenta = Number(value);
    this.form.get('idVenta')?.setValue(idVenta || '');
    this.lineas.clear();
    this.returnsForSale.set([]);

    if (!idVenta) return;

    this.loadingReturns.set(true);
    this.returnsApi.getAll({ idVenta }).subscribe({
      next: (returns) => {
        this.returnsForSale.set(returns);
        this.buildLines(idVenta);
        this.loadingReturns.set(false);
      },
      error: () => {
        this.returnsForSale.set([]);
        this.buildLines(idVenta);
        this.loadingReturns.set(false);
      },
    });
  }

  idProductoLinea(index: number): number {
    return Number(this.lineas.at(index).get('idProducto')?.value ?? 0);
  }

  productoLinea(index: number): Producto | undefined {
    const idProducto = this.idProductoLinea(index);
    return this.selectedSale?.detalles?.find((detalle) => detalle.idProducto === idProducto)?.producto;
  }

  vendidaProducto(idProducto: number): number {
    return (this.selectedSale?.detalles ?? [])
      .filter((detalle) => detalle.idProducto === idProducto)
      .reduce((total, detalle) => total + detalle.cantidad, 0);
  }

  devueltaProducto(idProducto: number): number {
    const excluir = this.devolucion?.idDevolucion;
    return this.returnsForSale()
      .filter((devolucion) => devolucion.idDevolucion !== excluir && devolucion.estado !== 'RECHAZADA')
      .flatMap((devolucion) => devolucion.detalles ?? [])
      .filter((detalle) => detalle.idProducto === idProducto)
      .reduce((total, detalle) => total + detalle.cantidad, 0);
  }

  disponibleProducto(idProducto: number): number {
    return Math.max(this.vendidaProducto(idProducto) - this.devueltaProducto(idProducto), 0);
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    this.errorMessage.set('');

    if (this.form.invalid) return;

    const raw = this.form.getRawValue();
    const detalles = (raw.detalles as Array<Record<string, number | string>>)
      .map((detalle) => ({
        idProducto: Number(detalle['idProducto']),
        cantidad: Number(detalle['cantidad'] ?? 0),
      }))
      .filter((detalle) => detalle.cantidad > 0);

    if (!detalles.length) {
      this.errorMessage.set('Indicá al menos un producto con cantidad mayor a cero.');
      return;
    }

    for (const detalle of detalles) {
      const disponible = this.disponibleProducto(detalle.idProducto);
      if (detalle.cantidad > disponible) {
        this.errorMessage.set(`La cantidad de ${this.nombreProducto(detalle.idProducto)} supera lo disponible (${disponible}).`);
        return;
      }
    }

    this.isSaving.set(true);
    this.save.emit({
      idVenta: Number(raw.idVenta),
      motivo: String(raw.motivo).trim(),
      detalles,
    });
  }

  setSaving(value: boolean): void {
    this.isSaving.set(value);
  }

  setError(message: string | null): void {
    this.errorMessage.set(message ?? '');
    this.isSaving.set(false);
  }

  onCancel(): void {
    this.cancel.emit();
  }

  private setupEdit(devolucion: Devolucion): void {
    this.form.patchValue({ idVenta: devolucion.idVenta, motivo: devolucion.motivo });
    this.form.get('idVenta')?.disable();

    const cantidades = (devolucion.detalles ?? []).reduce<Record<number, number>>((acc, detalle) => {
      acc[detalle.idProducto] = detalle.cantidad;
      return acc;
    }, {});

    this.loadingReturns.set(true);
    this.returnsApi.getAll({ idVenta: devolucion.idVenta }).subscribe({
      next: (returns) => {
        this.returnsForSale.set(returns);
        this.buildLines(devolucion.idVenta, cantidades);
        this.loadingReturns.set(false);
      },
      error: () => {
        this.returnsForSale.set([]);
        this.buildLines(devolucion.idVenta, cantidades);
        this.loadingReturns.set(false);
      },
    });
  }

  private buildLines(idVenta: number, cantidadesIniciales?: Record<number, number>): void {
    this.lineas.clear();

    const venta = this.ventas().find((item) => item.idVenta === idVenta);
    if (!venta?.detalles?.length) return;

    const productos = new Map<number, Producto>();
    for (const detalle of venta.detalles) {
      if (detalle.producto) productos.set(detalle.idProducto, detalle.producto);
    }

    for (const idProducto of productos.keys()) {
      const disponible = this.disponibleProducto(idProducto);
      const cantidad = cantidadesIniciales?.[idProducto] ?? 0;

      this.lineas.push(
        this.fb.group({
          idProducto: [idProducto, [Validators.required]],
          cantidad: [cantidad, [Validators.required, Validators.pattern(/^\d+$/), Validators.min(0), Validators.max(disponible)]],
        }),
      );
    }
  }

  private nombreProducto(idProducto: number): string {
    const producto = this.selectedSale?.detalles?.find((detalle) => detalle.idProducto === idProducto)?.producto;
    return producto?.descripcion ?? producto?.codigoInterno ?? `producto #${idProducto}`;
  }
}
