import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';

import { Producto } from '../../core/models/producto.model';
import { CreateAjusteStockPayload } from '../../core/models/stock.model';
import { ProductsApiService } from '../../core/services/products/products.api.service';
import { StockApiService } from '../../core/services/stock/stock.api.service';
import { DialogService } from '../../core/services/dialog/dialog.service';
import { AuthService } from '../../core/auth/auth.service';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { AlertasVencimientoService } from '../../core/services/lotes/alertas-vencimiento.service';
import { extractErrorMessage } from '../../core/utils/api-error.util';
import { BadgeTone, StatusBadgeComponent } from '../shared/status-badge/status-badge.component';
import { AdjustFormComponent } from './adjust-form.component';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe, NgClass, StatusBadgeComponent, AdjustFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Inventario</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Stock disponible y total, mínimos y vencimientos del depósito</p>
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
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Disponible / total</th>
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
                    <td class="px-3 py-3 text-right font-semibold text-[#ba1a1a]">
                      {{ prod.stockDisponible }}
                      <span class="text-xs font-normal text-[#7e7576]">/ {{ prod.stockActual }}</span>
                    </td>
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
                      <td class="px-3 py-3 whitespace-nowrap">{{ (item.lote.fechaVencimiento | date:'dd/MM/yyyy':'UTC') ?? '—' }}</td>
                      <td class="px-3 py-3 font-semibold" [ngClass]="item.dias < 0 ? 'text-[#ba1a1a]' : 'text-[#ef6c00]'">
                        {{ item.diasTexto }}
                      </td>
                      <td class="px-3 py-3">
                        <app-status-badge
                          [label]="item.dias < 0 ? 'Vencido' : 'Próximo a vencer'"
                          [tone]="item.dias < 0 ? 'danger' : 'warning'"
                        />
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
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock (disp. / total)</th>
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
                  <td class="px-3 py-3 text-right font-semibold">
                    {{ prod.stockDisponible | number }}
                    <span class="text-xs font-normal text-[#7e7576]">/ {{ prod.stockActual | number }}</span>
                  </td>
                  <td class="px-3 py-3 text-right">{{ prod.stockMinimo | number }}</td>
                  <td class="px-3 py-3 text-right">{{ prod.stockMaximo !== null ? (prod.stockMaximo | number) : '—' }}</td>
                  <td class="px-3 py-3">
                    @let estado = stockEstado(prod);
                    <app-status-badge [label]="estado.etiqueta" [tone]="estado.tone" />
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
export class InventoryComponent implements OnInit {
  private readonly stockApi = inject(StockApiService);
  private readonly productsApi = inject(ProductsApiService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(DialogService);
  private readonly alertasService = inject(AlertasStockService);
  private readonly alertasVencimientoService = inject(AlertasVencimientoService);
  private readonly route = inject(ActivatedRoute);

  readonly isEncargado = this.authService.getCurrentUser()?.role === 'encargado_stock';

  readonly productos = signal<Producto[]>([]);
  readonly resumenProductos = signal<Producto[]>([]);
  readonly showForm = signal(false);

  readonly tabs = [
    { id: 'resumen' as const, label: 'Resumen de stock', icono: 'inventory_2' },
    { id: 'alertas' as const, label: 'Stock mínimo alcanzado', icono: 'warning' },
    { id: 'vencimientos' as const, label: 'Lotes próximos a vencer', icono: 'event_busy' },
  ];
  readonly vistaTab = signal<'resumen' | 'alertas' | 'vencimientos'>('resumen');

  readonly productosActivos = computed(
    () => this.productos().filter((p) => p.activo).length,
  );
  readonly alertasStock = this.alertasService.alertas;
  readonly alertasVencimiento = this.alertasVencimientoService.alertas;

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

  stockEstado(prod: Producto): { etiqueta: string; tone: BadgeTone } {
    if (prod.stockDisponible <= 0) return { etiqueta: 'Sin stock', tone: 'danger' };
    if (prod.stockDisponible <= prod.stockMinimo) return { etiqueta: 'Bajo', tone: 'warning' };
    return { etiqueta: 'Óptimo', tone: 'success' };
  }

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
          this.alertasService.refresh();
        },
        error: (err) => {
          const msg = extractErrorMessage(err, 'No se pudo registrar el ajuste.');
          if (form.markError) {
            form.markError(msg);
          } else {
            form.resetState?.();
            form.setError?.(msg);
          }
        },
      });
  }
}

