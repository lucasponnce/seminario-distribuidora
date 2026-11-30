import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';

import { CreateVentaPayload, Venta } from '../../core/models/venta.model';
import { SalesApiService } from '../../core/services/sales/sales.api.service';
import { DialogService } from '../../core/services/dialog/dialog.service';
import { AuthService } from '../../core/auth/auth.service';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { CurrencyArsPipe } from '../shared/pipes/currency-ars.pipe';
import { StatusBadgeComponent, toneForEstado } from '../shared/status-badge/status-badge.component';
import { PaginationComponent } from '../shared/pagination/pagination.component';
import { SaleFormComponent } from './sale-form.component';
import { ProductsApiService } from "../../core/services/products/products.api.service";
import { extractErrorMessage } from '../../core/utils/api-error.util';

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [FormsModule, DatePipe, CurrencyArsPipe, StatusBadgeComponent, PaginationComponent, SaleFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Ventas</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Consulte y registre las ventas a clientes.</p>
        </div>
        @if (isVendedor) {
          <button
            (click)="openCreate()"
            class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
          >
            <span class="material-symbols-outlined text-sm">add</span>
            Nueva venta
          </button>
        }
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterVentas()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar por cliente, comprobante o producto..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterVentas()"
            class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
          >
            <option value="todos">Todos los estados</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="CONFIRMADA">Confirmadas</option>
            <option value="ENTREGADA">Entregadas</option>
            <option value="CANCELADA">Canceladas</option>
          </select>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">N.º</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Fecha</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Cliente</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Comprobante</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Total</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-[#1b1b1b]">
              @for (venta of pagedVentas(); track venta.idVenta) {
                <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                  <td class="px-3 py-4 font-mono text-xs font-semibold">{{ venta.idVenta }}</td>
                  <td class="px-3 py-4 whitespace-nowrap">{{ (venta.fechaHora | date:'dd/MM/yyyy HH:mm') ?? '—' }}</td>
                  <td class="px-3 py-4">
                    <div class="font-semibold">{{ venta.cliente?.razonSocial ?? 'Cliente #' + venta.idCliente }}</div>
                    @if (venta.cliente?.cuit) {
                      <div class="text-[11px] text-[#7e7576]">{{ venta.cliente?.cuit }}</div>
                    }
                  </td>
                  <td class="px-3 py-4">
                    <div class="font-mono text-xs">{{ venta.numeroComprobante }}</div>
                    <div class="text-[11px] text-[#7e7576]">{{ venta.tipoComprobante }}</div>
                  </td>
                  <td class="px-3 py-4 text-right font-semibold">{{ venta.total | currencyArs }}</td>
                  <td class="px-3 py-4">
                    <app-status-badge [label]="venta.estado" [tone]="toneForEstado(venta.estado)" />
                  </td>
                  <td class="px-3 py-4">
                    <div class="flex items-center gap-1">
                      <button
                        (click)="openDetail(venta)"
                        class="inline-flex items-center gap-1 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2.5 py-1.5 text-xs font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
                      >
                        <span class="material-symbols-outlined text-sm">visibility</span>
                        Detalle
                      </button>
                      @if (isVendedor && venta.estado === 'PENDIENTE') {
                        <button
                          (click)="openConfirmModal(venta)"
                          class="inline-flex items-center gap-1 rounded-lg bg-[#2e7d32] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1b5e20]"
                        >
                          <span class="material-symbols-outlined text-sm">check</span>
                          Confirmar
                        </button>
                        <button
                          (click)="onCancelar(venta)"
                          class="inline-flex items-center gap-1 rounded-lg border border-[#e2e2e2] px-2.5 py-1.5 text-xs font-semibold text-[#ba1a1a] transition hover:bg-[#ffebee]"
                        >
                          <span class="material-symbols-outlined text-sm">close</span>
                          Cancelar
                        </button>
                      }
                      @if (isVendedor && venta.estado === 'CONFIRMADA') {
                        <button
                          (click)="onEntregar(venta)"
                          class="inline-flex items-center gap-1 rounded-lg bg-[#1565c0] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0d47a1]"
                        >
                          <span class="material-symbols-outlined text-sm">local_shipping</span>
                          Entregar
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="px-3 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron ventas.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination
          [total]="filteredVentas().length"
          [page]="page()"
          [limit]="pageSize"
          unitLabel="ventas"
          (pageChange)="page.set($event)"
        />
      </div>

      @if (showDetail()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" (click)="closeDetail()">
          <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg" (click)="$event.stopPropagation()">
            <div class="mb-6 flex items-start justify-between">
              <div>
                <h3 class="text-xl font-semibold text-[#1b1b1b]">Venta #{{ selected()?.idVenta }}</h3>
                <p class="mt-1 text-sm text-[#4c4546]">
                  {{ selected()?.tipoComprobante }} · {{ selected()?.numeroComprobante }} · {{ selected()?.cliente?.razonSocial }}
                </p>
                <p class="mt-1 text-xs text-[#7e7576]">
                  {{ (selected()!.fechaHora | date:'dd/MM/yyyy HH:mm') ?? '—' }}
                  @if (selected()?.usuario) {
                    · {{ selected()?.usuario?.nombre }} {{ selected()?.usuario?.apellido }}
                  }
                </p>
              </div>
              <button
                (click)="closeDetail()"
                class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3]"
                aria-label="Cerrar"
              >
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>

            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="bg-[#f3f3f3] text-[#4c4546]">
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Cantidad</th>
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Precio unit.</th>
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody class="text-[#1b1b1b]">
                @for (detalle of selected()?.detalles ?? []; track detalle.idDetalle) {
                  <tr class="border-t border-[#e2e2e2]">
                    <td class="px-3 py-3">
                      <div class="font-semibold">{{ detalle.producto?.descripcion ?? 'Producto #' + detalle.idProducto }}</div>
                      @if (detalle.producto?.codigoInterno) {
                        <div class="font-mono text-xs text-[#7e7576]">{{ detalle.producto?.codigoInterno }}</div>
                      }
                      @if (detalle.detallesVentaLote?.length) {
                        <div class="mt-1 text-[11px] text-[#7e7576]">
                          Lotes:
                          @for (asignacion of detalle.detallesVentaLote; track asignacion.idDetalleVentaLote) {
                            <span class="mr-2">
                              {{ asignacion.lote?.numeroLote ?? 'Lote #' + asignacion.idLote }}
                              ({{ asignacion.cantidad }})
                            </span>
                          }
                        </div>
                      }
                    </td>
                    <td class="px-3 py-3 text-right">{{ detalle.cantidad }}</td>
                    <td class="px-3 py-3 text-right">{{ detalle.precioUnitarioHistorico | currencyArs }}</td>
                    <td class="px-3 py-3 text-right font-semibold">{{ detalle.subtotalLinea | currencyArs }}</td>
                  </tr>
                }
              </tbody>
            </table>

            <div class="mt-4 flex items-center justify-between border-t border-[#e2e2e2] pt-4">
              <app-status-badge [label]="selected()!.estado" [tone]="toneForEstado(selected()!.estado)" [dot]="false" />
              <p class="text-base font-semibold text-[#1b1b1b]">
                Total: <span class="text-[#000000]">{{ selected()!.total | currencyArs }}</span>
              </p>
            </div>
          </div>
        </div>
      }
            @if (confirmingVenta(); as venta) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" (click)="closeConfirmModal()">
          <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-xl" (click)="$event.stopPropagation()">
            <div class="mb-5 flex items-start justify-between">
              <div>
                <h3 class="text-xl font-semibold text-[#1b1b1b]">Confirmar Venta #{{ venta.idVenta }}</h3>
                <p class="mt-1 text-sm text-[#4c4546]">
                  Cliente: <span class="font-medium text-[#1b1b1b]">{{ venta.cliente?.razonSocial }}</span> · {{ venta.tipoComprobante }} {{ venta.numeroComprobante }}
                </p>
              </div>
              <button
                (click)="closeConfirmModal()"
                class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3]"
                aria-label="Cerrar"
              >
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>

            <div class="mb-4">
              <h4 class="mb-2 text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
                Validación de stock en depósito
              </h4>
              <table class="w-full border-collapse text-left text-sm">
                <thead>
                  <tr class="bg-[#f3f3f3] text-[#4c4546]">
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Cantidad</th>
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock actual</th>
                    <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-center">Estado</th>
                  </tr>
                </thead>
                <tbody class="text-[#1b1b1b]">
                  @for (d of venta.detalles ?? []; track d.idDetalle) {
                    @let stock = getStockDisponible(d.idProducto);
                    @let suficiente = stock >= d.cantidad;
                    <tr class="border-t border-[#e2e2e2]">
                      <td class="px-3 py-2.5">
                        <div class="font-medium">{{ d.producto?.descripcion ?? 'Producto #' + d.idProducto }}</div>
                        @if (d.producto?.codigoInterno) {
                          <div class="font-mono text-xs text-[#7e7576]">{{ d.producto?.codigoInterno }}</div>
                        }
                      </td>
                      <td class="px-3 py-2.5 text-right font-semibold">{{ d.cantidad }}</td>
                      <td class="px-3 py-2.5 text-right font-mono">{{ stock }}</td>
                      <td class="px-3 py-2.5 text-center">
                        @if (suficiente) {
                          <span class="inline-flex items-center gap-1 rounded-full bg-[#e8f5e9] px-2.5 py-0.5 text-xs font-semibold text-[#2e7d32]">
                            <span class="material-symbols-outlined text-xs">check_circle</span>
                            Disponible
                          </span>
                        } @else {
                          <span class="inline-flex items-center gap-1 rounded-full bg-[#ffebee] px-2.5 py-0.5 text-xs font-semibold text-[#ba1a1a]">
                            <span class="material-symbols-outlined text-xs">error</span>
                            Faltan {{ d.cantidad - stock }} u.
                          </span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            @if (!tieneStockSuficiente(venta)) {
              <div class="mb-4 flex items-center gap-2 rounded-lg border border-[#ffcdd2] bg-[#ffebee] p-3 text-xs font-medium text-[#ba1a1a]">
                <span class="material-symbols-outlined text-base">warning</span>
                <span>Uno o más productos no cuentan con stock suficiente en depósito.</span>
              </div>
            }

            <div class="flex justify-end gap-3 border-t border-[#e2e2e2] pt-4">
              <button
                type="button"
                (click)="closeConfirmModal()"
                class="rounded-lg border border-[#e2e2e2] px-4 py-2 text-sm font-semibold text-[#1b1b1b] transition hover:bg-[#f3f3f3]"
              >
                Cancelar
              </button>
              <button
                type="button"
                [disabled]="!tieneStockSuficiente(venta) || isConfirming()"
                (click)="confirmarVenta()"
                class="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white transition"
                [class.bg-[#2e7d32]]="tieneStockSuficiente(venta)"
                [class.hover:bg-[#1b5e20]]="tieneStockSuficiente(venta)"
                [class.bg-[#e2e2e2]]="!tieneStockSuficiente(venta)"
                [class.text-[#7e7576]]="!tieneStockSuficiente(venta)"
                [class.cursor-not-allowed]="!tieneStockSuficiente(venta) || isConfirming()"
              >
                <span class="material-symbols-outlined text-sm">check</span>
                {{ isConfirming() ? 'Confirmando...' : 'Confirmar venta' }}
              </button>
            </div>
          </div>
        </div>
      }

      @if (showForm()) {
        <app-sale-form
          #saleForm
          (save)="onSave($event, saleForm)"
          (cancel)="closeForm()"
        ></app-sale-form>
      }

      @if (errorModalMsg()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div class="w-full max-w-md rounded-xl border border-[#e2e8f0] bg-white p-6 shadow-xl space-y-4">
            <div class="space-y-1.5">
              <h3 class="text-base font-bold text-[#991b1b]">
                No se pudo completar la operación
              </h3>
              <p class="text-xs text-[#475569] leading-relaxed">
                {{ errorModalMsg() }}
              </p>
            </div>
            <div class="flex justify-end pt-2">
              <button
                type="button"
                (click)="errorModalMsg.set(null)"
                class="rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e293b] transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      }
    </section>
  `,
})
export class SalesComponent implements OnInit {
  private readonly salesApi = inject(SalesApiService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(DialogService);
  private readonly alertasService = inject(AlertasStockService);

  readonly errorModalMsg = signal<string | null>(null);

  readonly isVendedor = this.authService.getCurrentUser()?.role === 'vendedor';
  readonly allVentas = signal<Venta[]>([]);
  readonly filteredVentas = signal<Venta[]>([]);
  page = signal(1);
  readonly pageSize = 20;

  readonly pagedVentas = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredVentas().slice(start, start + this.pageSize);
  });
  readonly confirmingVenta = signal<Venta | null>(null);
  readonly isConfirming = signal(false);
  readonly confirmStockMap = signal<Record<number, number>>({});
  searchTerm = '';
  estadoFilter = 'todos';

  showForm = signal(false);
  showDetail = signal(false);
  selected = signal<Venta | null>(null);

  ngOnInit(): void {
    this.loadVentas();
  }

  loadVentas(): void {
    this.salesApi.getAll().subscribe((ventas) => {
      this.allVentas.set(ventas);
      this.filterVentas();
    });
  }

  filterVentas(): void {
    const term = this.searchTerm.toLowerCase();
    const estado = this.estadoFilter;
    const resultado = this.allVentas().filter((v) => {
      if (estado !== 'todos' && v.estado !== estado) return false;
      if (v.cliente?.razonSocial?.toLowerCase().includes(term)) return true;
      if (v.cliente?.cuit?.toLowerCase().includes(term)) return true;
      if (v.numeroComprobante?.toLowerCase().includes(term)) return true;
      if (v.tipoComprobante.toLowerCase().includes(term)) return true;
      return (
        v.detalles?.some((d) => {
          const descripcion = d.producto?.descripcion?.toLowerCase() ?? '';
          const codigo = d.producto?.codigoInterno?.toLowerCase() ?? '';
          return descripcion.includes(term) || codigo.includes(term);
        }) ?? false
      );
    });
    this.filteredVentas.set(resultado);
    this.page.set(1);
  }

  readonly toneForEstado = toneForEstado;

  openCreate(): void {
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
  }

  openDetail(venta: Venta): void {
    this.selected.set(venta);
    this.showDetail.set(true);
  }

  closeDetail(): void {
    this.showDetail.set(false);
    this.selected.set(null);
  }

  onSave(data: CreateVentaPayload, form: { setSaving: (v: boolean) => void; setError: (m: string | null) => void }): void {
    this.salesApi.create(data).subscribe({
      next: () => {
        this.closeForm();
        this.loadVentas();
      },
      error: (err) => {
        form.setSaving(false);
        form.setError(extractErrorMessage(err, 'No se pudo registrar la venta.'));
      },
    });
  }

  openConfirmModal(venta: Venta): void {
    this.confirmingVenta.set(venta);
    this.productsApi.getAll().subscribe({
      next: (prods) => {
        const map: Record<number, number> = {};
        for (const p of prods) {
          map[p.idProducto] = p.stockActual;
        }
        this.confirmStockMap.set(map);
      },
      error: () => {
        const map: Record<number, number> = {};
        for (const d of venta.detalles ?? []) {
          if (d.producto) map[d.idProducto] = d.producto.stockActual;
        }
        this.confirmStockMap.set(map);
      },
    });
  }

  closeConfirmModal(): void {
    this.confirmingVenta.set(null);
    this.confirmStockMap.set({});
  }

  getStockDisponible(idProducto: number): number {
    return this.confirmStockMap()[idProducto] ?? 0;
  }

  tieneStockSuficiente(venta: Venta): boolean {
    if (!venta.detalles?.length) return false;
    return venta.detalles.every((d) => this.getStockDisponible(d.idProducto) >= d.cantidad);
  }

  confirmarVenta(): void {
    const venta = this.confirmingVenta();
    if (!venta || !this.tieneStockSuficiente(venta) || this.isConfirming()) return;

    this.isConfirming.set(true);
    this.salesApi.confirmar(venta.idVenta).subscribe({
      next: () => {
        this.isConfirming.set(false);
        this.closeConfirmModal();
        this.loadVentas();
        this.alertasService.refresh();
      },
      error: (err) => {
        this.isConfirming.set(false);
        this.errorModalMsg.set(extractErrorMessage(err, 'No se pudo confirmar la venta.'));
      },
    });
  }

  async onCancelar(venta: Venta): Promise<void> {
    const confirmado = await this.dialog.confirm({
      title: 'Cancelar venta',
      message: `¿Cancelar la venta #${venta.idVenta}? Esta acción no se puede deshacer.`,
      confirmText: 'Cancelar venta',
      tone: 'danger',
    });
    if (!confirmado) return;

    this.salesApi.cancelar(venta.idVenta).subscribe({
      next: () => this.loadVentas(),
      error: (err) => this.errorModalMsg.set(extractErrorMessage(err, 'No se pudo cancelar la venta.')),
    });
  }

  async onEntregar(venta: Venta): Promise<void> {
    const confirmado = await this.dialog.confirm({
      title: 'Entregar venta',
      message: `¿Marcar la venta #${venta.idVenta} como entregada?`,
      confirmText: 'Entregar',
    });
    if (!confirmado) return;

    this.salesApi.entregar(venta.idVenta).subscribe({
      next: () => this.loadVentas(),
      error: (err) => this.errorModalMsg.set(extractErrorMessage(err, 'No se pudo entregar la venta.')),
    });
  }
}