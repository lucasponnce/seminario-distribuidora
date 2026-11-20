import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, NgClass } from '@angular/common';

import { Producto } from '../../core/models/producto.model';
import {
  CreateAjusteStockPayload,
  FindMovimientosParams,
  MovimientoStock,
  TipoMovimientoStock,
} from '../../core/models/stock.model';
import { HistorialPrecio, FindHistorialPreciosParams } from '../../core/models/historial-precio.model';
import { ProductsApiService } from '../../core/services/products/products.api.service';
import { StockApiService } from '../../core/services/stock/stock.api.service';
import { HistorialPreciosApiService } from '../../core/services/historial-precios/historial-precios.api.service';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-trazabilidad',
  standalone: true,
  imports: [FormsModule, DecimalPipe, NgClass],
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
                    <td class="px-3 py-4 whitespace-nowrap text-xs">{{ formatFechaHora(mov.fechaHora) }}</td>
                    <td class="px-3 py-4">
                      <div class="font-semibold">{{ mov.producto?.descripcion ?? 'Producto #' + mov.idProducto }}</div>
                      <div class="font-mono text-xs text-[#7e7576]">{{ mov.producto?.codigoInterno }}</div>
                    </td>
                    <td class="px-3 py-4">
                      <span
                        class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                        [ngClass]="tipoClase(mov.tipoOperacion)"
                      >
                        <span class="h-1.5 w-1.5 rounded-full" [ngClass]="tipoPunto(mov.tipoOperacion)"></span>
                        {{ tipoEtiqueta(mov.tipoOperacion) }}
                      </span>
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

          <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e2e2] pt-4">
            <p class="text-xs text-[#4c4546]">
              {{ totalMovimientos() | number }} movimientos · Página {{ pageStock() }} de {{ totalPagesStock }}
            </p>
            <div class="flex gap-2">
              <button
                (click)="paginaAnteriorStock()"
                [disabled]="pageStock() <= 1"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                (click)="paginaSiguienteStock()"
                [disabled]="pageStock() >= totalPagesStock"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </div>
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
                    <td class="px-3 py-4 whitespace-nowrap text-xs">{{ formatFechaHora(h.fechaHora) }}</td>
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

          <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e2e2] pt-4">
            <p class="text-xs text-[#4c4546]">
              {{ totalHistorial() | number }} registros · Página {{ pagePrecio() }} de {{ totalPagesPrecio }}
            </p>
            <div class="flex gap-2">
              <button
                (click)="paginaAnteriorPrecio()"
                [disabled]="pagePrecio() <= 1"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                (click)="paginaSiguientePrecio()"
                [disabled]="pagePrecio() >= totalPagesPrecio"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </div>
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

  get totalPagesStock(): number {
    return Math.max(1, Math.ceil(this.totalMovimientos() / this.limit));
  }

  get totalPagesPrecio(): number {
    return Math.max(1, Math.ceil(this.totalHistorial() / this.limit));
  }

  // ---------- Stock ----------
  loadMovimientos(): void {
    if (this.filtroDesdeStock && this.filtroHastaStock && this.filtroDesdeStock > this.filtroHastaStock) {
      alert('El rango de fechas es inválido.');
      return;
    }
    const params: FindMovimientosParams = { page: this.pageStock(), limit: this.limit };
    const idProducto = Number(this.filtroProductoStock);
    if (idProducto) params.idProducto = idProducto;
    if (this.filtroTipoStock) params.tipo = this.filtroTipoStock as TipoMovimientoStock;
    if (this.filtroDesdeStock) params.desde = new Date(`${this.filtroDesdeStock}T00:00:00`).toISOString();
    if (this.filtroHastaStock) params.hasta = new Date(`${this.filtroHastaStock}T23:59:59.999`).toISOString();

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

  paginaAnteriorStock(): void {
    if (this.pageStock() <= 1) return;
    this.pageStock.update((p) => p - 1);
    this.loadMovimientos();
  }

  paginaSiguienteStock(): void {
    if (this.pageStock() >= this.totalPagesStock) return;
    this.pageStock.update((p) => p + 1);
    this.loadMovimientos();
  }

  // ---------- Precios ----------
  loadHistorial(): void {
    if (this.filtroDesdePrecio && this.filtroHastaPrecio && this.filtroDesdePrecio > this.filtroHastaPrecio) {
      alert('El rango de fechas es inválido.');
      return;
    }
    const params: FindHistorialPreciosParams = { page: this.pagePrecio(), limit: this.limit };
    const idProducto = Number(this.filtroProductoPrecio);
    if (idProducto) params.idProducto = idProducto;
    if (this.filtroDesdePrecio) params.desde = new Date(`${this.filtroDesdePrecio}T00:00:00`).toISOString();
    if (this.filtroHastaPrecio) params.hasta = new Date(`${this.filtroHastaPrecio}T23:59:59.999`).toISOString();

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

  paginaAnteriorPrecio(): void {
    if (this.pagePrecio() <= 1) return;
    this.pagePrecio.update((p) => p - 1);
    this.loadHistorial();
  }

  paginaSiguientePrecio(): void {
    if (this.pagePrecio() >= this.totalPagesPrecio) return;
    this.pagePrecio.update((p) => p + 1);
    this.loadHistorial();
  }

  // ---------- Formateo ----------
  formatFechaHora(value: string): string {
    if (!value) return '—';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '—';
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = date.getFullYear();
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${d}/${m}/${y} ${h}:${min}`;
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

  tipoClase(tipo: TipoMovimientoStock): string {
    const map: Record<TipoMovimientoStock, string> = {
      VENTA: 'bg-[#ffebee] text-[#ba1a1a]',
      COMPRA: 'bg-[#e8f5e9] text-[#2e7d32]',
      AJUSTE: 'bg-[#fff3e0] text-[#ef6c00]',
      DEVOLUCION: 'bg-[#e3f2fd] text-[#1565c0]',
    };
    return map[tipo] ?? 'bg-[#f3f3f3] text-[#4c4546]';
  }

  tipoPunto(tipo: TipoMovimientoStock): string {
    const map: Record<TipoMovimientoStock, string> = {
      VENTA: 'bg-[#ba1a1a]',
      COMPRA: 'bg-[#2e7d32]',
      AJUSTE: 'bg-[#ef6c00]',
      DEVOLUCION: 'bg-[#1565c0]',
    };
    return map[tipo] ?? 'bg-[#4c4546]';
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