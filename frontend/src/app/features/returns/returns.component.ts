import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import {
  CreateDevolucionPayload,
  Devolucion,
  ReviewDevolucionPayload,
} from '../../core/models/devolucion.model';
import { ReturnsApiService } from '../../core/services/returns/returns.api.service';
import { extractReturnsErrorMessage } from '../../core/services/returns/returns-error.util';
import { AuthService } from '../../core/auth/auth.service';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { ReturnFormComponent } from './return-form.component';
import { ReturnReviewComponent } from './return-review.component';

@Component({
  selector: 'app-returns',
  standalone: true,
  imports: [FormsModule, NgClass, ReturnFormComponent, ReturnReviewComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Devoluciones</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Siga los pedidos de devolución y la recuperación de producto.</p>
        </div>
        @if (isEncargado) {
          <button
            (click)="openCreate()"
            class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
          >
            <span class="material-symbols-outlined text-sm">add</span>
            Nueva devolución
          </button>
        }
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterDevoluciones()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar por N.º, venta, cliente, comprobante, producto o motivo..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterDevoluciones()"
            class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
          >
            <option value="todos">Todos los estados</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="ACEPTADA">Aceptadas</option>
            <option value="RECHAZADA">Rechazadas</option>
          </select>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">N.º</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Fecha</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Venta</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Cliente</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Productos</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Motivo</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-[#1b1b1b]">
              @for (devolucion of filteredDevoluciones(); track devolucion.idDevolucion) {
                <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                  <td class="px-3 py-4 font-mono text-xs font-semibold">{{ devolucion.idDevolucion }}</td>
                  <td class="px-3 py-4 whitespace-nowrap">{{ formatFechaHora(devolucion.fechaHora) }}</td>
                  <td class="px-3 py-4">
                    <div class="font-mono text-xs">{{ devolucion.venta?.numeroComprobante ?? 'Venta #' + devolucion.idVenta }}</div>
                    <div class="text-[11px] text-[#7e7576]">Venta #{{ devolucion.idVenta }}</div>
                  </td>
                  <td class="px-3 py-4 font-semibold">
                    {{ devolucion.venta?.cliente?.razonSocial ?? 'Cliente #' + (devolucion.venta?.idCliente ?? '—') }}
                  </td>
                  <td class="px-3 py-4">
                    @for (detalle of devolucion.detalles ?? []; track detalle.idDetalleDevolucion) {
                      <div class="text-xs">
                        {{ detalle.producto?.descripcion ?? 'Producto #' + detalle.idProducto }}
                        <span class="font-semibold">×{{ detalle.cantidad }}</span>
                      </div>
                    }
                  </td>
                  <td class="max-w-[220px] px-3 py-4 text-xs text-[#4c4546]">{{ devolucion.motivo }}</td>
                  <td class="px-3 py-4">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="estadoClasses(devolucion.estado)"
                    >
                      <span class="h-1.5 w-1.5 rounded-full" [ngClass]="estadoDot(devolucion.estado)"></span>
                      {{ devolucion.estado }}
                    </span>
                  </td>
                  <td class="px-3 py-4">
                    <div class="flex items-center gap-1">
                      <button
                        (click)="openDetail(devolucion)"
                        class="inline-flex items-center gap-1 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2.5 py-1.5 text-xs font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
                      >
                        <span class="material-symbols-outlined text-sm">visibility</span>
                        Detalle
                      </button>
                      @if (isEncargado && devolucion.estado === 'PENDIENTE') {
                        <button
                          (click)="openEdit(devolucion)"
                          class="inline-flex items-center gap-1 rounded-lg border border-[#e2e2e2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1b1b1b] transition hover:bg-[#f3f3f3]"
                        >
                          <span class="material-symbols-outlined text-sm">edit</span>
                          Editar
                        </button>
                        <button
                          (click)="openReview(devolucion)"
                          class="inline-flex items-center gap-1 rounded-lg bg-[#000000] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#303030]"
                        >
                          <span class="material-symbols-outlined text-sm">fact_check</span>
                          Revisar
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="8" class="px-3 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron devoluciones.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showDetail() && selected(); as devolucion) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" (click)="closeDetail()">
          <div class="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg" (click)="$event.stopPropagation()">
            <div class="mb-6 flex items-start justify-between">
              <div>
                <h3 class="text-xl font-semibold text-[#1b1b1b]">Devolución #{{ devolucion.idDevolucion }}</h3>
                <p class="mt-1 text-sm text-[#4c4546]">
                  Venta #{{ devolucion.idVenta }} · {{ devolucion.venta?.numeroComprobante }}
                  · {{ devolucion.venta?.cliente?.razonSocial }}
                </p>
                <p class="mt-1 text-xs text-[#7e7576]">{{ formatFechaHora(devolucion.fechaHora) }}</p>
              </div>
              <button
                (click)="closeDetail()"
                class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3]"
                aria-label="Cerrar"
              >
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>

            <div class="mb-5 grid grid-cols-1 gap-3 rounded-lg bg-[#f9f9f9] p-4 text-sm sm:grid-cols-2">
              <div>
                <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Motivo</span>
                <span class="font-medium text-[#1b1b1b]">{{ devolucion.motivo }}</span>
              </div>
              <div>
                <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Registrada por</span>
                <span class="font-medium text-[#1b1b1b]">
                  {{ devolucion.usuarioRegistra?.nombre }} {{ devolucion.usuarioRegistra?.apellido }}
                </span>
              </div>
              @if (devolucion.fechaResolucion) {
                <div>
                  <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Resuelta</span>
                  <span class="font-medium text-[#1b1b1b]">{{ formatFechaHora(devolucion.fechaResolucion) }}</span>
                </div>
                <div>
                  <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Revisada por</span>
                  <span class="font-medium text-[#1b1b1b]">
                    {{ devolucion.usuarioRevisa?.nombre }} {{ devolucion.usuarioRevisa?.apellido }}
                  </span>
                </div>
              }
              @if (devolucion.observaciones) {
                <div class="sm:col-span-2">
                  <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Observaciones</span>
                  <span class="font-medium text-[#1b1b1b]">{{ devolucion.observaciones }}</span>
                </div>
              }
            </div>

            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="bg-[#f3f3f3] text-[#4c4546]">
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Cantidad</th>
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock actual</th>
                </tr>
              </thead>
              <tbody class="text-[#1b1b1b]">
                @for (detalle of devolucion.detalles ?? []; track detalle.idDetalleDevolucion) {
                  <tr class="border-t border-[#e2e2e2]">
                    <td class="px-3 py-3">
                      <div class="font-semibold">{{ detalle.producto?.descripcion ?? 'Producto #' + detalle.idProducto }}</div>
                      <div class="font-mono text-xs text-[#7e7576]">{{ detalle.producto?.codigoInterno }}</div>
                    </td>
                    <td class="px-3 py-3 text-right font-semibold">{{ detalle.cantidad }}</td>
                    <td class="px-3 py-3 text-right">{{ detalle.producto?.stockActual ?? '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>

            <div class="mt-4 flex items-center justify-between border-t border-[#e2e2e2] pt-4">
              <span
                class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                [ngClass]="estadoClasses(devolucion.estado)"
              >
                {{ devolucion.estado }}
              </span>
              @if (isEncargado && devolucion.estado === 'PENDIENTE') {
                <button
                  (click)="closeDetail(); openReview(devolucion)"
                  class="inline-flex items-center gap-1.5 rounded-lg bg-[#000000] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#303030]"
                >
                  <span class="material-symbols-outlined text-sm">fact_check</span>
                  Revisar devolución
                </button>
              }
            </div>
          </div>
        </div>
      }

      @if (showForm()) {
        <app-return-form
          #returnForm
          [devolucion]="editing()"
          (save)="onSave($event, returnForm)"
          (cancel)="closeForm()"
        ></app-return-form>
      }

      @if (showReview() && reviewing(); as devolucion) {
        <app-return-review
          #returnReview
          [devolucion]="devolucion"
          (save)="onReviewSave($event, returnReview)"
          (cancel)="closeReview()"
        ></app-return-review>
      }
    </section>
  `,
})
export class ReturnsComponent implements OnInit {
  private readonly returnsApi = inject(ReturnsApiService);
  private readonly authService = inject(AuthService);
  private readonly alertasService = inject(AlertasStockService);

  readonly isEncargado = this.authService.getCurrentUser()?.role === 'encargado_devolucion';
  readonly allDevoluciones = signal<Devolucion[]>([]);
  readonly filteredDevoluciones = signal<Devolucion[]>([]);

  searchTerm = '';
  estadoFilter = 'todos';

  showForm = signal(false);
  showDetail = signal(false);
  showReview = signal(false);
  selected = signal<Devolucion | null>(null);
  editing = signal<Devolucion | null>(null);
  reviewing = signal<Devolucion | null>(null);

  ngOnInit(): void {
    this.loadDevoluciones();
  }

  loadDevoluciones(): void {
    this.returnsApi.getAll().subscribe({
      next: (devoluciones) => {
        this.allDevoluciones.set(devoluciones);
        this.filterDevoluciones();
      },
      error: (err) => {
        alert(extractReturnsErrorMessage(err, 'No se pudieron cargar las devoluciones.'));
      },
    });
  }

  filterDevoluciones(): void {
    const term = this.searchTerm.toLowerCase().trim().replace(/^#/, '');
    const estado = this.estadoFilter;

    const resultado = this.allDevoluciones().filter((devolucion) => {
      if (estado !== 'todos' && devolucion.estado !== estado) return false;
      if (!term) return true;

      if (String(devolucion.idDevolucion).includes(term)) return true;
      if (String(devolucion.idVenta).includes(term)) return true;
      if (devolucion.motivo?.toLowerCase().includes(term)) return true;
      if (devolucion.venta?.cliente?.razonSocial?.toLowerCase().includes(term)) return true;
      if (devolucion.venta?.numeroComprobante?.toLowerCase().includes(term)) return true;
      if (devolucion.venta?.tipoComprobante?.toLowerCase().includes(term)) return true;

      return (
        devolucion.detalles?.some((detalle) => {
          const descripcion = detalle.producto?.descripcion?.toLowerCase() ?? '';
          const codigo = detalle.producto?.codigoInterno?.toLowerCase() ?? '';
          return descripcion.includes(term) || codigo.includes(term);
        }) ?? false
      );
    });

    this.filteredDevoluciones.set(resultado);
  }

  formatFechaHora(value: string | null | undefined): string {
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

  private readonly estadoClassesMap: Record<string, string> = {
    PENDIENTE: 'bg-[#fff3e0] text-[#ef6c00]',
    ACEPTADA: 'bg-[#e8f5e9] text-[#2e7d32]',
    RECHAZADA: 'bg-[#ffebee] text-[#ba1a1a]',
  };

  private readonly estadoDotMap: Record<string, string> = {
    PENDIENTE: 'bg-[#ef6c00]',
    ACEPTADA: 'bg-[#2e7d32]',
    RECHAZADA: 'bg-[#ba1a1a]',
  };

  estadoClasses(estado: string): string {
    return this.estadoClassesMap[estado] ?? 'bg-[#f3f3f3] text-[#4c4546]';
  }

  estadoDot(estado: string): string {
    return this.estadoDotMap[estado] ?? 'bg-[#4c4546]';
  }

  openCreate(): void {
    this.editing.set(null);
    this.showForm.set(true);
  }

  openEdit(devolucion: Devolucion): void {
    this.editing.set(devolucion);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editing.set(null);
  }

  openDetail(devolucion: Devolucion): void {
    this.selected.set(devolucion);
    this.showDetail.set(true);
  }

  closeDetail(): void {
    this.showDetail.set(false);
    this.selected.set(null);
  }

  openReview(devolucion: Devolucion): void {
    this.reviewing.set(devolucion);
    this.showReview.set(true);
  }

  closeReview(): void {
    this.showReview.set(false);
    this.reviewing.set(null);
  }

  onSave(
    data: CreateDevolucionPayload,
    form: { setSaving: (value: boolean) => void; setError: (message: string | null) => void },
  ): void {
    const editando = this.editing();

    const request$ = editando
      ? this.returnsApi.update(editando.idDevolucion, { motivo: data.motivo, detalles: data.detalles })
      : this.returnsApi.create(data);

    request$.subscribe({
      next: () => {
        this.closeForm();
        this.loadDevoluciones();
      },
      error: (err) => {
        form.setError(extractReturnsErrorMessage(err, 'No se pudo guardar la devolución.'));
      },
    });
  }

  onReviewSave(
    data: ReviewDevolucionPayload,
    review: { setSaving: (value: boolean) => void; setError: (message: string | null) => void },
  ): void {
    const devolucion = this.reviewing();
    if (!devolucion) return;

    this.returnsApi.revisar(devolucion.idDevolucion, data).subscribe({
      next: () => {
        this.closeReview();
        this.loadDevoluciones();
        this.alertasService.refresh();
      },
      error: (err) => {
        review.setError(extractReturnsErrorMessage(err, 'No se pudo registrar la revisión.'));
      },
    });
  }
}
