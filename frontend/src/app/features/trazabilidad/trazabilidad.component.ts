import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe, NgClass } from '@angular/common';

import { Producto } from '../../core/models/producto.model';
import {
  FindMovimientosParams,
  MovimientoStock,
  TipoMovimientoStock,
} from '../../core/models/stock.model';
import { HistorialPrecio, FindHistorialPreciosParams } from '../../core/models/historial-precio.model';
import { ProductsApiService } from '../../core/services/products/products.api.service';
import { StockApiService } from '../../core/services/stock/stock.api.service';
import { HistorialPreciosApiService } from '../../core/services/historial-precios/historial-precios.api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PaginationComponent } from '../shared/pagination/pagination.component';
import { StatusBadgeComponent, toneForEstado } from '../shared/status-badge/status-badge.component';

@Component({
  selector: 'app-trazabilidad',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe, NgClass, PaginationComponent, StatusBadgeComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Trazabilidad y auditoría</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Registro de operaciones que modifican el stock y los precios: usuario, fecha/hora y valores anterior/nuevo.</p>
        </div>
      </div>

      <!-- Pestañas -->
      <div class="flex flex-wrap gap-2">
        @for (tab of tabs; track tab.id) {
          <button
            (click)="vistaTab.set(tab.id)"
            class="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition"
            [ngClass]="
              vistaTab() === tab.id
                ? 'border-[#000000] bg-[#000000] text-white'
                : 'border-[#e2e2e2] bg-white text-[#4c4546] hover:bg-[#f3f3f3]'
            "
          >
            <span class="material-symbols-outlined text-sm">{{ tab.icono }}</span>
            {{ tab.label }}
          </button>
        }
      </div>

      <!-- ================= MOVIMIENTOS DE STOCK ================= -->
      @if (vistaTab() === 'stock') {
        <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
          <h3 class="mb-4 text-base font-semibold text-[#1b1b1b]">Movimientos de stock</h3>

          <div class="mb-5 flex flex-wrap items-center gap-3">
            <select
              [(ngModel)]="filtroProductoStock"
              (change)="aplicarFiltrosStock()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
            >
              <option value="">Todos los productos</option>
              @for (prod of productos(); track prod.idProducto) {
                <option [value]="prod.idProducto">{{ prod.codigoInterno }} — {{ prod.descripcion }}</option>
              }
            </select>

            <select
              [(ngModel)]="filtroTipoStock"
              (change)="aplicarFiltrosStock()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
            >
              <option value="">Todas las operaciones</option>
              <option value="VENTA">Ventas</option>
              <option value="COMPRA">Compras</option>
              <option value="AJUSTE">Ajustes</option>
              <option value="DEVOLUCION">Devoluciones</option>
            </select>

            <label class="flex items-center gap-2 text-sm text-[#4c4546]">
              Desde
              <input
                type="date"
                [(ngModel)]="filtroDesdeStock"
                (change)="aplicarFiltrosStock()"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-3 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </label>
            <label class="flex items-center gap-2 text-sm text-[#4c4546]">
              Hasta
              <input
                type="date"
                [(ngModel)]="filtroHastaStock"
                (change)="aplicarFiltrosStock()"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-3 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </label>

            <button
              (click)="limpiarFiltrosStock()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
            >
              Limpiar
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="bg-[#f3f3f3] text-[#4c4546]">
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Fecha</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Operación</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Cantidad</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Usuario</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Motivo / Referencia</th>
                </tr>
              </thead>
              <tbody class="text-[#1b1b1b]">
                @for (mov of movimientos(); track mov.idMovimiento) {
                  <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                    <td class="px-3 py-4 whitespace-nowrap text-xs">{{ (mov.fechaHora | date:'dd/MM/yyyy HH:mm') ?? '—' }}</td>
                    <td class="px-3 py-4">
                      <div class="font-semibold">{{ mov.producto?.descripcion ?? 'Producto #' + mov.idProducto }}</div>
                      <div class="font-mono text-xs text-[#7e7576]">{{ mov.producto?.codigoInterno }}</div>
                    </td>
                    <td class="px-3 py-4">
                      <app-status-badge
                        [label]="tipoEtiqueta(mov.tipoOperacion)"
                        [tone]="toneForEstado(mov.tipoOperacion)"
                      />
                    </td>
                    <td
                      class="px-3 py-4 text-right font-semibold"
                      [ngClass]="mov.cantidad > 0 ? 'text-[#2e7d32]' : 'text-[#ba1a1a]'"
                    >
                      {{ mov.cantidad > 0 ? '+' : '' }}{{ mov.cantidad }}
                    </td>
                    <td class="px-3 py-4 text-right text-xs whitespace-nowrap">
                      {{ mov.stockAnterior | number }} → {{ mov.stockNuevo | number }}
                    </td>
                    <td class="px-3 py-4 text-xs">
                      {{ mov.usuario?.nombre }} {{ mov.usuario?.apellido }}
                      @if (mov.lote?.numeroLote) {
                        <div class="text-[11px] text-[#7e7576]">Lote {{ mov.lote?.numeroLote }}</div>
                      }
                    </td>
                    <td class="px-3 py-4">
                      <div class="text-xs">{{ mov.motivo ?? '—' }}</div>
                      <div class="text-[11px] text-[#7e7576]">{{ formatReferencia(mov) }}</div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="px-3 py-8 text-center text-sm text-[#4c4546]">
                      No se encontraron movimientos.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [total]="totalMovimientos()"
            [page]="pageStock()"
            [limit]="limit"
            unitLabel="movimientos"
            (pageChange)="pageStock.set($event); loadMovimientos()"
          />
        </div>
      }

      <!-- ================= CAMBIOS DE PRECIO ================= -->
      @if (vistaTab() === 'precios' && isAdmin) {
        <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
          <h3 class="mb-4 text-base font-semibold text-[#1b1b1b]">Cambios de precio</h3>

          <div class="mb-5 flex flex-wrap items-center gap-3">
            <select
              [(ngModel)]="filtroProductoPrecio"
              (change)="aplicarFiltrosPrecio()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
            >
              <option value="">Todos los productos</option>
              @for (prod of productos(); track prod.idProducto) {
                <option [value]="prod.idProducto">{{ prod.codigoInterno }} — {{ prod.descripcion }}</option>
              }
            </select>

            <label class="flex items-center gap-2 text-sm text-[#4c4546]">
              Desde
              <input
                type="date"
                [(ngModel)]="filtroDesdePrecio"
                (change)="aplicarFiltrosPrecio()"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-3 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </label>
            <label class="flex items-center gap-2 text-sm text-[#4c4546]">
              Hasta
              <input
                type="date"
                [(ngModel)]="filtroHastaPrecio"
                (change)="aplicarFiltrosPrecio()"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-3 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              />
            </label>

            <button
              (click)="limpiarFiltrosPrecio()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
            >
              Limpiar
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="bg-[#f3f3f3] text-[#4c4546]">
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Fecha</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Usuario</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">P. Costo</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">P. Venta</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">P. Mayorista</th>
                </tr>
              </thead>
              <tbody class="text-[#1b1b1b]">
                @for (h of historial(); track h.idHistorial) {
                  <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                    <td class="px-3 py-4 whitespace-nowrap text-xs">{{ (h.fechaHora | date:'dd/MM/yyyy HH:mm') ?? '—' }}</td>
                    <td class="px-3 py-4">
                      <div class="font-semibold">{{ h.producto?.descripcion ?? 'Producto #' + h.idProducto }}</div>
                      <div class="font-mono text-xs text-[#7e7576]">{{ h.producto?.codigoInterno }}</div>
                    </td>
                    <td class="px-3 py-4 text-xs">
                      {{ h.usuario?.nombre }} {{ h.usuario?.apellido }}
                      <div class="text-[11px] text-[#7e7576]">{{ h.usuario?.username }}</div>
                    </td>
                    <td class="px-3 py-4 text-right text-xs whitespace-nowrap">
                      {{ formatMoney(h.precioCostoAnterior) }} → <span [ngClass]="changed(h.precioCostoAnterior, h.precioCostoNuevo) ? 'font-semibold text-[#1565c0]' : ''">{{ formatMoney(h.precioCostoNuevo) }}</span>
                    </td>
                    <td class="px-3 py-4 text-right text-xs whitespace-nowrap">
                      {{ formatMoney(h.precioVentaAnterior) }} → <span [ngClass]="changed(h.precioVentaAnterior, h.precioVentaNuevo) ? 'font-semibold text-[#1565c0]' : ''">{{ formatMoney(h.precioVentaNuevo) }}</span>
                    </td>
                    <td class="px-3 py-4 text-right text-xs whitespace-nowrap">
                      {{ formatMoney(h.precioMayoristaAnterior) }} → <span [ngClass]="changed(h.precioMayoristaAnterior, h.precioMayoristaNuevo) ? 'font-semibold text-[#1565c0]' : ''">{{ formatMoney(h.precioMayoristaNuevo) }}</span>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="px-3 py-8 text-center text-sm text-[#4c4546]">
                      No se encontraron cambios de precio.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [total]="totalHistorial()"
            [page]="pagePrecio()"
            [limit]="limit"
            unitLabel="registros"
            (pageChange)="pagePrecio.set($event); loadHistorial()"
          />
        </div>
      }
    </section>
  `,
})
export class TrazabilidadComponent implements OnInit {
  private readonly stockApi = inject(StockApiService);
  private readonly historialApi = inject(HistorialPreciosApiService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly authService = inject(AuthService);

  readonly isAdmin = this.authService.getCurrentUser()?.role === 'administrador';

  readonly productos = signal<Producto[]>([]);
  readonly movimientos = signal<MovimientoStock[]>([]);
  readonly totalMovimientos = signal(0);
  readonly pageStock = signal(1);
  readonly limit = 25;

  readonly historial = signal<HistorialPrecio[]>([]);
  readonly totalHistorial = signal(0);
  readonly pagePrecio = signal(1);

  readonly vistaTab = signal<'stock' | 'precios'>('stock');
  readonly toneForEstado = toneForEstado;

  get tabs(): { id: 'stock' | 'precios'; label: string; icono: string }[] {
    const base: { id: 'stock' | 'precios'; label: string; icono: string }[] = [
      { id: 'stock', label: 'Movimientos de stock', icono: 'swap_horiz' },
    ];
    if (this.isAdmin) {
      base.push({ id: 'precios', label: 'Cambios de precio', icono: 'sell' });
    }
    return base;
  }

  // Filtros stock
  filtroProductoStock = '';
  filtroTipoStock = '';
  filtroDesdeStock = '';
  filtroHastaStock = '';

  // Filtros precio
  filtroProductoPrecio = '';
  filtroDesdePrecio = '';
  filtroHastaPrecio = '';

  ngOnInit(): void {
    this.productsApi.getAll().subscribe({
      next: (prods) => this.productos.set(prods),
      error: () => {},
    });
    this.loadMovimientos();
    if (this.isAdmin) {
      this.loadHistorial();
    }
  }

  private buildBaseParams(
    page: number,
    producto: string,
    desde: string,
    hasta: string,
  ): { page: number; limit: number; idProducto?: number; desde?: string; hasta?: string } | null {
    if (desde && hasta && desde > hasta) {
      alert('El rango de fechas es inválido.');
      return null;
    }
    const params: { page: number; limit: number; idProducto?: number; desde?: string; hasta?: string } = {
      page,
      limit: this.limit,
    };
    const idProducto = Number(producto);
    if (idProducto) params.idProducto = idProducto;
    if (desde) params.desde = new Date(`${desde}T00:00:00`).toISOString();
    if (hasta) params.hasta = new Date(`${hasta}T23:59:59.999`).toISOString();
    return params;
  }

  loadMovimientos(): void {
    const base = this.buildBaseParams(
      this.pageStock(),
      this.filtroProductoStock,
      this.filtroDesdeStock,
      this.filtroHastaStock,
    );
    if (!base) return;
    const params: FindMovimientosParams = base;
    if (this.filtroTipoStock) params.tipo = this.filtroTipoStock as TipoMovimientoStock;

    this.stockApi.getMovimientos(params).subscribe({
      next: (pagina) => {
        this.movimientos.set(pagina.items);
        this.totalMovimientos.set(pagina.total);
        this.pageStock.set(pagina.page);
      },
      error: () => alert('No se pudo cargar el historial de movimientos.'),
    });
  }

  aplicarFiltrosStock(): void {
    this.pageStock.set(1);
    this.loadMovimientos();
  }

  limpiarFiltrosStock(): void {
    this.filtroProductoStock = '';
    this.filtroTipoStock = '';
    this.filtroDesdeStock = '';
    this.filtroHastaStock = '';
    this.aplicarFiltrosStock();
  }

  loadHistorial(): void {
    const params: FindHistorialPreciosParams | null = this.buildBaseParams(
      this.pagePrecio(),
      this.filtroProductoPrecio,
      this.filtroDesdePrecio,
      this.filtroHastaPrecio,
    );
    if (!params) return;

    this.historialApi.getAll(params).subscribe({
      next: (pagina) => {
        this.historial.set(pagina.items);
        this.totalHistorial.set(pagina.total);
        this.pagePrecio.set(pagina.page);
      },
      error: () => alert('No se pudo cargar el historial de precios.'),
    });
  }

  aplicarFiltrosPrecio(): void {
    this.pagePrecio.set(1);
    this.loadHistorial();
  }

  limpiarFiltrosPrecio(): void {
    this.filtroProductoPrecio = '';
    this.filtroDesdePrecio = '';
    this.filtroHastaPrecio = '';
    this.aplicarFiltrosPrecio();
  }

  formatMoney(value: number | null): string {
    if (value === null || value === undefined) return '—';
    return `$${Number(value).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  changed(a: number | null, b: number | null): boolean {
    return a !== b;
  }

  formatReferencia(mov: MovimientoStock): string {
    if (!mov.referenciaId) return 'Sin referencia (ajuste manual)';
    const prefijos: Record<string, string> = {
      VENTA: 'Venta',
      COMPRA: 'Compra',
      DEVOLUCION: 'Devolución',
    };
    return `${prefijos[mov.tipoOperacion] ?? ''} #${mov.referenciaId}`;
  }

  tipoEtiqueta(tipo: TipoMovimientoStock): string {
    const map: Record<TipoMovimientoStock, string> = {
      VENTA: 'Venta',
      COMPRA: 'Compra',
      AJUSTE: 'Ajuste',
      DEVOLUCION: 'Devolución',
    };
    return map[tipo] ?? tipo;
  }
}