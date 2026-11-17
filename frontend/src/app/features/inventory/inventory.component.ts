import { Component, OnInit, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, NgClass } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { Producto } from '../../core/models/producto.model';
import {
  CreateAjusteStockPayload,
  FindMovimientosParams,
  MovimientoStock,
  TipoMovimientoStock,
} from '../../core/models/stock.model';
import { ProductsApiService } from '../../core/services/products/products.api.service';
import { StockApiService } from '../../core/services/stock/stock.api.service';
import { DialogService } from '../../core/services/dialog/dialog.service';
import { AuthService } from '../../core/auth/auth.service';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { AlertasVencimientoService } from '../../core/services/lotes/alertas-vencimiento.service';
import { AdjustFormComponent } from './adjust-form.component';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [FormsModule, DecimalPipe, NgClass, AdjustFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Inventario</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Monitoree el estado del stock y el movimiento de depósito.</p>
        </div>
        @if (isEncargado) {
          <button
            (click)="openCreate()"
            class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
          >
            <span class="material-symbols-outlined text-sm">add</span>
            Nuevo ajuste
          </button>
        }
      </div>

      <!-- Pestañas de vistas (sin badges numéricos) -->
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

      <!-- Indicadores generales (números gris neutro, bordes dinámicos con alerta) -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-xl border border-[#e2e2e2] bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Productos activos</p>
          <p class="mt-2 text-2xl font-bold text-[#1b1b1b]">{{ productosActivos() }}</p>
        </div>
        <div
          class="rounded-xl bg-white p-5 shadow-sm transition"
          [ngClass]="alertasStock().length > 0 ? 'border-2 border-[#dc2626]' : 'border border-[#e2e2e2]'"
        >
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Stock bajo o en mínimo</p>
          <p class="mt-2 text-2xl font-bold text-[#1b1b1b]">
            {{ alertasStock().length }}
          </p>
        </div>
        <div
          class="rounded-xl bg-white p-5 shadow-sm transition"
          [ngClass]="alertasVencimiento().length > 0 ? 'border-2 border-[#eab308]' : 'border border-[#e2e2e2]'"
        >
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Lotes próx. a vencer</p>
          <p class="mt-2 text-2xl font-bold text-[#1b1b1b]">
            {{ alertasVencimiento().length }}
          </p>
        </div>
        <div class="rounded-xl border border-[#e2e2e2] bg-white p-5 shadow-sm">
          <p class="text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Movimientos registrados</p>
          <p class="mt-2 text-2xl font-bold text-[#1b1b1b]">{{ totalMovimientos() | number }}</p>
          <p class="text-[11px] text-[#7e7576]">con los filtros aplicados</p>
        </div>
      </div>

      @if (vistaTab() === 'alertas') {
        <!-- RF-26 / CU-38: alertas de stock mínimo -->
        <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-4 flex items-center gap-2">
          <span class="material-symbols-outlined text-[#ba1a1a]">warning</span>
          <h3 class="text-base font-semibold text-[#1b1b1b]">Productos con stock mínimo alcanzado</h3>
        </div>
        @if (alertasStock().length === 0) {
          <p class="py-4 text-center text-sm text-[#4c4546]">No hay productos con stock por debajo del mínimo.</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="bg-[#f3f3f3] text-[#4c4546]">
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock actual</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock mínimo</th>
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Faltante</th>
                </tr>
              </thead>
              <tbody class="text-[#1b1b1b]">
                @for (prod of alertasStock(); track prod.idProducto) {
                  <tr class="border-t border-[#e2e2e2]">
                    <td class="px-3 py-3">
                      <div class="font-semibold">{{ prod.descripcion ?? 'Producto #' + prod.idProducto }}</div>
                      <div class="font-mono text-xs text-[#7e7576]">{{ prod.codigoInterno }}</div>
                    </td>
                    <td class="px-3 py-3 text-right font-semibold text-[#ba1a1a]">{{ prod.stockActual }}</td>
                    <td class="px-3 py-3 text-right">{{ prod.stockMinimo }}</td>
                    <td class="px-3 py-3 text-right font-semibold">
                      {{ prod.faltante }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
      }

      @if (vistaTab() === 'vencimientos') {
        <!-- RF-28 / CU-39: alertas de vencimiento próximo -->
        <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
          <div class="mb-4 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[#ef6c00]">event_busy</span>
              <h3 class="text-base font-semibold text-[#1b1b1b]">Lotes próximos a vencer o vencidos</h3>
            </div>
            <span class="text-xs text-[#7e7576]">Criterio FEFO · 7 días de anticipación (RN 04)</span>
          </div>

          @if (alertasVencimiento().length === 0) {
            <p class="py-4 text-center text-sm text-[#4c4546]">No hay lotes activos próximos a vencer ni vencidos en depósito.</p>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full border-collapse text-left text-sm">
                <thead>
                  <tr class="bg-[#f3f3f3] text-[#4c4546]">
                    <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                    <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">N.º de lote</th>
                    <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Cantidad</th>
                    <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Vencimiento</th>
                    <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Plazo</th>
                    <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                  </tr>
                </thead>
                <tbody class="text-[#1b1b1b]">
                  @for (item of alertasVencimiento(); track item.lote.idLote) {
                    <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                      <td class="px-3 py-3">
                        <div class="font-semibold">{{ item.lote.producto?.descripcion ?? 'Producto #' + item.lote.idProducto }}</div>
                        <div class="font-mono text-xs text-[#7e7576]">{{ item.lote.producto?.codigoInterno }}</div>
                      </td>
                      <td class="px-3 py-3 font-mono text-xs font-semibold">{{ item.lote.numeroLote }}</td>
                      <td class="px-3 py-3 text-right font-semibold">{{ item.lote.cantidad }}</td>
                      <td class="px-3 py-3 whitespace-nowrap">{{ formatFechaLote(item.lote.fechaVencimiento) }}</td>
                      <td class="px-3 py-3 font-semibold" [ngClass]="item.dias < 0 ? 'text-[#ba1a1a]' : 'text-[#ef6c00]'">
                        {{ item.diasTexto }}
                      </td>
                      <td class="px-3 py-3">
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                          [ngClass]="item.dias < 0 ? 'bg-[#ffebee] text-[#ba1a1a]' : 'bg-[#fff3e0] text-[#ef6c00]'"
                        >
                          <span class="h-1.5 w-1.5 rounded-full" [ngClass]="item.dias < 0 ? 'bg-[#ba1a1a]' : 'bg-[#ef6c00]'"></span>
                          {{ item.dias < 0 ? 'Vencido' : 'Próximo a vencer' }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      @if (vistaTab() === 'resumen') {
      <!-- Resumen de stock por producto -->
      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <h3 class="mr-auto text-base font-semibold text-[#1b1b1b]">Resumen de stock por producto</h3>
          <div class="relative w-full max-w-xs">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchStock"
              (input)="filtrarResumen()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar por código o descripción..."
              type="text"
            />
          </div>
          <label class="flex cursor-pointer items-center gap-2 text-sm text-[#1b1b1b]">
            <input type="checkbox" [(ngModel)]="incluirInactivos" (change)="filtrarResumen()" class="h-4 w-4 accent-[#000000]" />
            Incluir dados de baja
          </label>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Unidad</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock actual</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Mínimo</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Máximo</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
              </tr>
            </thead>
            <tbody class="text-[#1b1b1b]">
              @for (prod of resumenProductos(); track prod.idProducto) {
                <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]" [ngClass]="!prod.activo ? 'opacity-50' : ''">
                  <td class="px-3 py-3">
                    <div class="font-semibold">{{ prod.descripcion ?? 'Producto #' + prod.idProducto }}</div>
                    <div class="font-mono text-xs text-[#7e7576]">{{ prod.codigoInterno }}</div>
                  </td>
                  <td class="px-3 py-3">{{ prod.unidadMedida ?? '—' }}</td>
                  <td class="px-3 py-3 text-right font-semibold">{{ prod.stockActual | number }}</td>
                  <td class="px-3 py-3 text-right">{{ prod.stockMinimo | number }}</td>
                  <td class="px-3 py-3 text-right">{{ prod.stockMaximo !== null ? (prod.stockMaximo | number) : '—' }}</td>
                  <td class="px-3 py-3">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="stockEstado(prod).clases"
                    >
                      <span class="h-1.5 w-1.5 rounded-full" [ngClass]="stockEstado(prod).punto"></span>
                      {{ stockEstado(prod).etiqueta }}
                    </span>
                    @if (!prod.activo) {
                      <span class="ml-2 text-[11px] text-[#7e7576]">Dado de baja</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-3 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron productos.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      }

      @if (vistaTab() === 'historial') {
      <!-- RF-25 / CU-40: historial de movimientos -->
      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <h3 class="mb-4 text-base font-semibold text-[#1b1b1b]">Historial de movimientos de stock</h3>

        <div class="mb-5 flex flex-wrap items-center gap-3">
          <select
            [(ngModel)]="filtroProducto"
            (change)="aplicarFiltros()"
            class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
          >
            <option value="">Todos los productos</option>
            @for (prod of productos(); track prod.idProducto) {
              <option [value]="prod.idProducto">{{ prod.codigoInterno }} — {{ prod.descripcion }}</option>
            }
          </select>

          <select
            [(ngModel)]="filtroTipo"
            (change)="aplicarFiltros()"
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
              [(ngModel)]="filtroDesde"
              (change)="aplicarFiltros()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-3 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
            />
          </label>
          <label class="flex items-center gap-2 text-sm text-[#4c4546]">
            Hasta
            <input
              type="date"
              [(ngModel)]="filtroHasta"
              (change)="aplicarFiltros()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-3 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
            />
          </label>

          <button
            (click)="limpiarFiltros()"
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

        <!-- Paginación -->
        <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e2e2] pt-4">
          <p class="text-xs text-[#4c4546]">
            {{ totalMovimientos() | number }} movimientos · Página {{ page() }} de {{ totalPages }}
          </p>
          <div class="flex gap-2">
            <button
              (click)="paginaAnterior()"
              [disabled]="page() <= 1"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              (click)="paginaSiguiente()"
              [disabled]="page() >= totalPages"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
      }

      @if (showForm()) {
        <app-adjust-form
          #adjustForm
          (save)="onSave($event, adjustForm)"
          (cancel)="closeForm()"
        ></app-adjust-form>
      }
    </section>
  `,
})
export class InventoryComponent implements OnInit, OnDestroy {
  private readonly stockApi = inject(StockApiService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(DialogService);
  private readonly alertasService = inject(AlertasStockService);
  private readonly alertasVencimientoService = inject(AlertasVencimientoService);
  private readonly route = inject(ActivatedRoute);

  // RF-24: sólo el encargado de stock registra ajustes; el admin sólo consulta
  readonly isEncargado = this.authService.getCurrentUser()?.role === 'encargado_stock';

  readonly productos = signal<Producto[]>([]);
  readonly resumenProductos = signal<Producto[]>([]);
  readonly movimientos = signal<MovimientoStock[]>([]);
  readonly totalMovimientos = signal(0);
  readonly page = signal(1);
  readonly limit = 25;
  readonly showForm = signal(false);

  private movimientosSub?: Subscription;

  readonly tabs = [
    { id: 'resumen' as const, label: 'Resumen de stock', icono: 'inventory_2' },
    { id: 'alertas' as const, label: 'Stock mínimo alcanzado', icono: 'warning' },
    { id: 'vencimientos' as const, label: 'Lotes próximos a vencer', icono: 'event_busy' },
    { id: 'historial' as const, label: 'Historial de movimientos', icono: 'swap_horiz' },
  ];
  readonly vistaTab = signal<'resumen' | 'alertas' | 'vencimientos' | 'historial'>('resumen');

  readonly productosActivos = computed(
    () => this.productos().filter((p) => p.activo).length,
  );
  // RF-26 / RN-02: alertas provistas por el servicio compartido (fuente única)
    readonly alertasStock = this.alertasService.alertas;
  readonly alertasVencimiento = this.alertasVencimientoService.alertas;

  // Filtros del historial
  filtroProducto = '';
  filtroTipo = '';
  filtroDesde = '';
  filtroHasta = '';

  // Filtros del resumen
  searchStock = '';
  incluirInactivos = false;

  ngOnInit(): void {
    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    if (tabParam === 'alertas' || tabParam === 'vencimientos') {
      this.vistaTab.set(tabParam);
    }
    this.alertasVencimientoService.refresh();
    this.alertasService.refresh();
    this.loadProductos();
    this.loadMovimientos();
  }

  ngOnDestroy(): void {
    this.movimientosSub?.unsubscribe();
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalMovimientos() / this.limit));
  }

  private loadProductos(): void {
    this.productsApi.getAll().subscribe({
      next: (productos) => {
        this.productos.set(productos);
        this.filtrarResumen();
      },
      error: () => alert('No se pudieron cargar los productos.'),
    });
  }

  loadMovimientos(): void {
    // Cancelar request anterior para evitar condición de carrera entre filtros
    this.movimientosSub?.unsubscribe();

    if (this.filtroDesde && this.filtroHasta && this.filtroDesde > this.filtroHasta) {
      this.movimientos.set([]);
      this.totalMovimientos.set(0);
      this.page.set(1);
      alert('El rango de fechas es inválido. La fecha "Desde" no puede ser mayor que "Hasta".');
      return;
    }

    const params: FindMovimientosParams = { page: this.page(), limit: this.limit };

    const idProducto = Number(this.filtroProducto);
    if (idProducto) params.idProducto = idProducto;
    if (this.filtroTipo) params.tipo = this.filtroTipo as TipoMovimientoStock;
    if (this.filtroDesde) {
      params.desde = new Date(`${this.filtroDesde}T00:00:00`).toISOString();
    }
    if (this.filtroHasta) {
      params.hasta = new Date(`${this.filtroHasta}T23:59:59.999`).toISOString();
    }

    this.movimientosSub = this.stockApi.getMovimientos(params).subscribe({
      next: (pagina) => {
        // Si el filtro dejó la página fuera de rango, volvemos a la primera
        if (pagina.items.length === 0 && pagina.total > 0 && pagina.page > 1) {
          this.page.set(1);
          this.loadMovimientos();
          return;
        }
        this.movimientos.set(pagina.items);
        this.totalMovimientos.set(pagina.total);
        this.page.set(pagina.page);
      },
      error: () => alert('No se pudo cargar el historial de movimientos.'),
    });
  }

  aplicarFiltros(): void {
    this.page.set(1);
    this.loadMovimientos();
  }

  limpiarFiltros(): void {
    this.filtroProducto = '';
    this.filtroTipo = '';
    this.filtroDesde = '';
    this.filtroHasta = '';
    this.aplicarFiltros();
  }

  paginaAnterior(): void {
    if (this.page() <= 1) return;
    this.page.update((p) => p - 1);
    this.loadMovimientos();
  }

  paginaSiguiente(): void {
    if (this.page() >= this.totalPages) return;
    this.page.update((p) => p + 1);
    this.loadMovimientos();
  }

  filtrarResumen(): void {
    const term = this.searchStock.trim().toLowerCase();
    const incluirInactivos = this.incluirInactivos;

    this.resumenProductos.set(
      this.productos().filter((p) => {
        if (!incluirInactivos && !p.activo) return false;
        if (!term) return true;
        return (
          (p.descripcion ?? '').toLowerCase().includes(term) ||
          p.codigoInterno.toLowerCase().includes(term) ||
          (p.codigoBarras ?? '').toLowerCase().includes(term)
        );
      }),
    );
  }

  // ---------------------------------------------------------------
  // Formateo
  // ---------------------------------------------------------------
  formatFechaHora(value: string): string {
    if (!value) return "—";
    const date = new Date(value);
    if (isNaN(date.getTime())) return "—";

    const d = String(date.getDate()).padStart(2, "0");
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const y = date.getFullYear();
    const h = String(date.getHours()).padStart(2, "0");
    const min = String(date.getMinutes()).padStart(2, "0");

    return `${d}/${m}/${y} ${h}:${min}`;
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

  stockEstado(prod: Producto): { etiqueta: string; clases: string; punto: string } {
    if (prod.stockActual <= 0) {
      return {
        etiqueta: 'Sin stock',
        clases: 'bg-[#ffebee] text-[#ba1a1a]',
        punto: 'bg-[#ba1a1a]',
      };
    }
    if (prod.stockActual <= prod.stockMinimo) {
      return {
        etiqueta: 'Bajo',
        clases: 'bg-[#fff3e0] text-[#ef6c00]',
        punto: 'bg-[#ef6c00]',
      };
    }
    return {
      etiqueta: 'Óptimo',
      clases: 'bg-[#e8f5e9] text-[#2e7d32]',
      punto: 'bg-[#2e7d32]',
    };
  }

  private readonly tipoClasesMap: Record<TipoMovimientoStock, string> = {
    VENTA: 'bg-[#ffebee] text-[#ba1a1a]',
    COMPRA: 'bg-[#e8f5e9] text-[#2e7d32]',
    AJUSTE: 'bg-[#fff3e0] text-[#ef6c00]',
    DEVOLUCION: 'bg-[#e3f2fd] text-[#1565c0]',
  };

  private readonly tipoPuntoMap: Record<TipoMovimientoStock, string> = {
    VENTA: 'bg-[#ba1a1a]',
    COMPRA: 'bg-[#2e7d32]',
    AJUSTE: 'bg-[#ef6c00]',
    DEVOLUCION: 'bg-[#1565c0]',
  };

  private readonly tipoEtiquetasMap: Record<TipoMovimientoStock, string> = {
    VENTA: 'Venta',
    COMPRA: 'Compra',
    AJUSTE: 'Ajuste',
    DEVOLUCION: 'Devolución',
  };

  tipoClase(tipo: TipoMovimientoStock): string {
    return this.tipoClasesMap[tipo] ?? 'bg-[#f3f3f3] text-[#4c4546]';
  }

  tipoPunto(tipo: TipoMovimientoStock): string {
    return this.tipoPuntoMap[tipo] ?? 'bg-[#4c4546]';
  }

  tipoEtiqueta(tipo: TipoMovimientoStock): string {
    return this.tipoEtiquetasMap[tipo] ?? tipo;
  }

  // ---------------------------------------------------------------
  // Ajuste de stock (RF-24 / CU-37)
  // ---------------------------------------------------------------
  openCreate(): void {
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
  }

  async onSave(
    data: CreateAjusteStockPayload,
    form: {
      setSaving: (v: boolean) => void;
      setError: (m: string | null) => void;
      resetState?: () => void;
      markError?: (m: string | null) => void;
    },
  ): Promise<void> {
    const producto = this.productos().find((p) => p.idProducto === data.idProducto);
    const stockActual = producto?.stockActual ?? 0;
    const resultante = stockActual + data.cantidad;

    // RF-16: confirmación explícita antes de aplicar el ajuste
    const confirmado = await this.dialog.confirm({
      title: 'Confirmar ajuste de stock',
      message:
        `${producto?.descripcion ?? 'Producto #' + data.idProducto}: ` +
        `${data.cantidad > 0 ? '+' : ''}${data.cantidad} unidades. ` +
        `Stock ${stockActual} → ${resultante}. Motivo: "${data.motivo}"`,
      confirmText: 'Aplicar ajuste',
      tone: data.cantidad < 0 ? 'danger' : 'default',
    });
    if (!confirmado) {
      form.setSaving?.(false);
      form.resetState?.();
      return;
    }

    this.stockApi
      .ajustar(data)
      .pipe(
        finalize(() => {
          form.setSaving?.(false);
        }),
      )
      .subscribe({
        next: () => {
          form.resetState?.();
          this.closeForm();
          this.loadProductos();
          this.loadMovimientos();
          this.alertasService.refresh();
        },
        error: (err) => {
          const msg =
            (err as { error?: { message?: string } })?.error?.message ??
            (err as { message?: string })?.message ??
            'No se pudo registrar el ajuste.';
          if (form.markError) {
            form.markError(msg);
          } else {
            form.resetState?.();
            form.setError?.(msg);
          }
        },
      });
  }

  formatFechaLote(fecha: string): string {
    if (!fecha) return '—';
    const [y, m, d] = fecha.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
}
