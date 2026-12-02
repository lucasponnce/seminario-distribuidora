import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';

import {
  CreateDevolucionPayload,
  Devolucion,
  ReviewDevolucionPayload,
} from '../../core/models/devolucion.model';
import { ReturnsApiService } from '../../core/services/returns/returns.api.service';
import { extractErrorMessage } from '../../core/utils/api-error.util';
import { AuthService } from '../../core/auth/auth.service';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { StatusBadgeComponent, toneForEstado } from '../shared/status-badge/status-badge.component';
import { ReturnFormComponent } from './return-form.component';
import { ReturnReviewComponent } from './return-review.component';

@Component({
  selector: 'app-returns',
  standalone: true,
  imports: [FormsModule, DatePipe, StatusBadgeComponent, ReturnFormComponent, ReturnReviewComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Devoluciones</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Solicitudes de devolución recibidas de clientes</p>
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

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 sm:p-8 shadow-sm">
        <div class="mb-6 flex flex-wrap items-center gap-3">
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
          <table class="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr class="border-b border-gray-200 text-gray-400">
                <th class="w-36 px-6 py-3.5 text-xs font-medium uppercase tracking-wider">Devolución</th>
                <th class="w-40 px-6 py-3.5 text-xs font-medium uppercase tracking-wider">Venta</th>
                <th class="px-6 py-3.5 text-xs font-medium uppercase tracking-wider">Cliente</th>
                <th class="px-6 py-3.5 text-xs font-medium uppercase tracking-wider">Productos</th>
                <th class="w-36 px-6 py-3.5 text-xs font-medium uppercase tracking-wider">Estado</th>
                <th class="w-[156px] px-6 py-3.5 text-right text-xs font-medium uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-[#1b1b1b]">
              @for (devolucion of filteredDevoluciones(); track devolucion.idDevolucion) {
                <tr class="group border-t border-gray-100 transition-colors hover:bg-gray-50/60">
                  <td class="w-36 px-6 py-5 whitespace-nowrap align-top">
                    <div class="font-mono text-sm font-semibold text-[#1b1b1b]">#{{ devolucion.idDevolucion }}</div>
                    <div class="mt-0.5 text-[13px] text-gray-400">{{ (devolucion.fechaHora | date:'dd/MM/yyyy HH:mm') ?? '—' }}</div>
                  </td>
                  <td class="w-40 px-6 py-5 whitespace-nowrap align-top">
                    <div class="font-mono text-[13px] text-gray-500">{{ devolucion.venta?.numeroComprobante ?? 'Venta #' + devolucion.idVenta }}</div>
                    <div class="mt-0.5 text-xs text-gray-400">Venta #{{ devolucion.idVenta }}</div>
                  </td>
                  <td class="px-6 py-5 align-top text-[15px] font-semibold leading-relaxed text-[#1b1b1b]">
                    {{ devolucion.venta?.cliente?.razonSocial ?? 'Cliente #' + (devolucion.venta?.idCliente ?? '—') }}
                  </td>
                  <td class="px-6 py-5 align-top leading-relaxed text-gray-700">
                    <div class="line-clamp-2 space-y-1">
                      @for (detalle of devolucion.detalles ?? []; track detalle.idDetalleDevolucion) {
                        <div class="text-sm font-normal">
                          {{ detalle.producto?.descripcion ?? 'Producto #' + detalle.idProducto }}
                          <span class="ml-1 inline-block rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-600">×{{ detalle.cantidad }}</span>
                        </div>
                      }
                    </div>
                  </td>
                  <td class="w-36 px-6 py-5 align-top">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                      [class]="
                        devolucion.estado === 'ACEPTADA'
                          ? 'bg-emerald-50 text-emerald-700'
                          : devolucion.estado === 'RECHAZADA'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                      "
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [class]="
                          devolucion.estado === 'ACEPTADA'
                            ? 'bg-emerald-500'
                            : devolucion.estado === 'RECHAZADA'
                              ? 'bg-rose-500'
                              : 'bg-amber-500'
                        "
                      ></span>
                      {{
                        devolucion.estado === 'ACEPTADA'
                          ? 'Aceptada'
                          : devolucion.estado === 'RECHAZADA'
                            ? 'Rechazada'
                            : 'Pendiente'
                      }}
                    </span>
                  </td>
                  <td class="w-[156px] px-6 py-5 align-top text-right">
                    <div class="flex items-center justify-end gap-2">
                      @if (isEncargado && devolucion.estado === 'PENDIENTE') {
                        <button
                          (click)="openDetail(devolucion)"
                          title="Ver detalle"
                          class="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 opacity-0 transition hover:bg-gray-100 group-hover:opacity-100"
                        >
                          <span class="material-symbols-outlined text-base">visibility</span>
                        </button>
                        <button
                          (click)="openEdit(devolucion)"
                          title="Editar devolución"
                          class="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 opacity-0 transition hover:bg-gray-100 group-hover:opacity-100"
                        >
                          <span class="material-symbols-outlined text-base">edit</span>
                        </button>
                        <button
                          (click)="openReview(devolucion)"
                          class="inline-flex items-center gap-1.5 rounded-lg bg-[#000000] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#303030]"
                        >
                          <span class="material-symbols-outlined text-sm">fact_check</span>
                          Revisar
                        </button>
                      } @else {
                        <button
                          (click)="openDetail(devolucion)"
                          title="Ver detalle"
                          class="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-1.5 text-gray-600 transition hover:bg-gray-100"
                        >
                          <span class="material-symbols-outlined text-base">visibility</span>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-3 py-8 text-center text-sm text-[#4c4546]">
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
                <p class="mt-1 text-xs text-[#7e7576]">{{ (devolucion.fechaHora | date:'dd/MM/yyyy HH:mm') ?? '—' }}</p>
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
                  <span class="font-medium text-[#1b1b1b]">{{ (devolucion.fechaResolucion | date:'dd/MM/yyyy HH:mm') ?? '—' }}</span>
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
              <app-status-badge [label]="devolucion.estado" [tone]="toneForEstado(devolucion.estado)" [dot]="false" />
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
        alert(extractErrorMessage(err, 'No se pudieron cargar las devoluciones.'));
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

  readonly toneForEstado = toneForEstado;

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
        form.setError(extractErrorMessage(err, 'No se pudo guardar la devolución.'));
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
        review.setError(extractErrorMessage(err, 'No se pudo registrar la revisión.'));
      },
    });
  }
}

