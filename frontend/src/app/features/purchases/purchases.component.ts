import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import { Compra, CreateCompraPayload } from '../../core/models/compra.model';
import { PurchasesApiService } from '../../core/services/purchases/purchases.api.service';
import { DialogService } from '../../core/services/dialog/dialog.service';
import { AuthService } from '../../core/auth/auth.service';
import { AlertasStockService } from '../../core/services/stock/alertas-stock.service';
import { CurrencyArsPipe } from '../shared/pipes/currency-ars.pipe';
import { PurchaseFormComponent } from './purchase-form.component';

@Component({
  selector: 'app-purchases',
  standalone: true,
  imports: [FormsModule, NgClass, CurrencyArsPipe, PurchaseFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Compras</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Registre y confirme las compras a proveedores.</p>
        </div>
        @if (!isReadOnly) {
          <button
            (click)="openCreate()"
            class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
          >
            <span class="material-symbols-outlined text-sm">add</span>
            Nueva compra
          </button>
        }
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterCompras()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar por proveedor, comprobante o producto..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterCompras()"
            class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
          >
            <option value="todos">Todos los estados</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="CONFIRMADA">Confirmadas</option>
            <option value="CANCELADA">Canceladas</option>
          </select>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">N.º</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Fecha</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Proveedor</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Comprobante</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Total</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-[#1b1b1b]">
              @for (compra of filteredCompras(); track compra.idCompra) {
                <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                  <td class="px-3 py-4 font-mono text-xs font-semibold">{{ compra.idCompra }}</td>
                  <td class="px-3 py-4 whitespace-nowrap">{{ formatFechaHora(compra.fechaHora) }}</td>
                  <td class="px-3 py-4 font-semibold">{{ compra.proveedor?.razonSocial ?? 'Proveedor #' + compra.idProveedor }}</td>
                  <td class="px-3 py-4">
                    @if (compra.numeroComprobante) {
                      <div class="font-mono text-xs">{{ compra.numeroComprobante }}</div>
                    } @else {
                      <span class="text-[#7e7576]">—</span>
                    }
                    <div class="text-[11px] text-[#7e7576]">{{ compra.tipoComprobante }}</div>
                  </td>
                  <td class="px-3 py-4 text-right font-semibold">{{ compra.total | currencyArs }}</td>
                  <td class="px-3 py-4">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="estadoClasses(compra.estado)"
                    >
                      <span class="h-1.5 w-1.5 rounded-full" [ngClass]="estadoDot(compra.estado)"></span>
                      {{ compra.estado }}
                    </span>
                  </td>
                  <td class="px-3 py-4">
                    <div class="flex items-center gap-1">
                      <button
                        (click)="openDetail(compra)"
                        class="inline-flex items-center gap-1 rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-2.5 py-1.5 text-xs font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
                      >
                        <span class="material-symbols-outlined text-sm">visibility</span>
                        Detalle
                      </button>
                      @if (!isReadOnly && compra.estado === 'PENDIENTE') {
                        <button
                          (click)="onConfirmar(compra)"
                          class="inline-flex items-center gap-1 rounded-lg bg-[#2e7d32] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1b5e20]"
                        >
                          <span class="material-symbols-outlined text-sm">check</span>
                          Confirmar
                        </button>
                        <button
                          (click)="onCancelar(compra)"
                          class="inline-flex items-center gap-1 rounded-lg border border-[#e2e2e2] px-2.5 py-1.5 text-xs font-semibold text-[#ba1a1a] transition hover:bg-[#ffebee]"
                        >
                          <span class="material-symbols-outlined text-sm">close</span>
                          Cancelar
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="px-3 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron compras.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showDetail()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" (click)="closeDetail()">
          <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg" (click)="$event.stopPropagation()">
            <div class="mb-6 flex items-start justify-between">
              <div>
                <h3 class="text-xl font-semibold text-[#1b1b1b]">Compra #{{ selected()?.idCompra }}</h3>
                <p class="mt-1 text-sm text-[#4c4546]">
                  {{ selected()?.tipoComprobante }}
                  @if (selected()?.numeroComprobante) {
                    · {{ selected()?.numeroComprobante }}
                  }
                  · {{ selected()?.proveedor?.razonSocial }}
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
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Costo unit.</th>
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody class="text-[#1b1b1b]">
                @for (detalle of selected()?.detalles ?? []; track detalle.idDetalleCompra) {
                  <tr class="border-t border-[#e2e2e2]">
                    <td class="px-3 py-3">
                      <div class="font-semibold">{{ detalle.producto?.descripcion ?? 'Producto #' + detalle.idProducto }}</div>
                      @if (detalle.numeroLote) {
                        <div class="font-mono text-xs text-[#7e7576]">Lote {{ detalle.numeroLote }}</div>
                      }
                    </td>
                    <td class="px-3 py-3 text-right">{{ detalle.cantidad }}</td>
                    <td class="px-3 py-3 text-right">{{ detalle.precioCostoHistorico | currencyArs }}</td>
                    <td class="px-3 py-3 text-right font-semibold">{{ detalle.subtotalLinea | currencyArs }}</td>
                  </tr>
                }
              </tbody>
            </table>

            <div class="mt-4 flex items-center justify-between border-t border-[#e2e2e2] pt-4">
              <span
                class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                [ngClass]="estadoClasses(selected()!.estado)"
              >
                {{ selected()!.estado }}
              </span>
              <p class="text-base font-semibold text-[#1b1b1b]">
                Total: <span class="text-[#000000]">{{ selected()!.total | currencyArs }}</span>
              </p>
            </div>
          </div>
        </div>
      }

      @if (showForm()) {
        <app-purchase-form
          #purchaseForm
          (save)="onSave($event, purchaseForm)"
          (cancel)="closeForm()"
        ></app-purchase-form>
      }
    </section>
  `,
})
export class PurchasesComponent implements OnInit {
  private readonly purchasesApi = inject(PurchasesApiService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(DialogService);
  private readonly alertasService = inject(AlertasStockService);

  readonly isReadOnly = this.authService.getCurrentUser()?.role === 'administrador';
  readonly allCompras = signal<Compra[]>([]);
  readonly filteredCompras = signal<Compra[]>([]);
  searchTerm = '';
  estadoFilter = 'todos';
  showForm = signal(false);
  showDetail = signal(false);
  selected = signal<Compra | null>(null);

  ngOnInit(): void {
    this.loadCompras();
  }

  loadCompras(): void {
    this.purchasesApi.getAll().subscribe((compras) => {
      this.allCompras.set(compras);
      this.filterCompras();
    });
  }

  filterCompras(): void {
    const term = this.searchTerm.toLowerCase();
    const estado = this.estadoFilter;
    const resultado = this.allCompras().filter((c) => {
      if (estado !== 'todos' && c.estado !== estado) return false;
      if (c.proveedor?.razonSocial?.toLowerCase().includes(term)) return true;
      if (c.numeroComprobante?.toLowerCase().includes(term)) return true;
      if (c.tipoComprobante.toLowerCase().includes(term)) return true;
      return (
        c.detalles?.some((d) => {
          const descripcion = d.producto?.descripcion?.toLowerCase() ?? '';
          const codigo = d.producto?.codigoInterno?.toLowerCase() ?? '';
          return descripcion.includes(term) || codigo.includes(term);
        }) ?? false
      );
    });
    this.filteredCompras.set(resultado);
  }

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

  private readonly estadoClassesMap: Record<string, string> = {
    PENDIENTE: "bg-[#fff3e0] text-[#ef6c00]",
    CONFIRMADA: "bg-[#e8f5e9] text-[#2e7d32]",
    RECIBIDA: "bg-[#e3f2fd] text-[#1565c0]",
    CANCELADA: "bg-[#ffebee] text-[#ba1a1a]",
  };

  private readonly estadoDotMap: Record<string, string> = {
    PENDIENTE: "bg-[#ef6c00]",
    CONFIRMADA: "bg-[#2e7d32]",
    RECIBIDA: "bg-[#1565c0]",
    CANCELADA: "bg-[#ba1a1a]",
  };

  estadoClasses(estado: string): string {
    return this.estadoClassesMap[estado] ?? "bg-[#f3f3f3] text-[#4c4546]";
  }

  estadoDot(estado: string): string {
    return this.estadoDotMap[estado] ?? "bg-[#4c4546]";
  }


  openCreate(): void {
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
  }

  openDetail(compra: Compra): void {
    this.selected.set(compra);
    this.showDetail.set(true);
  }

  closeDetail(): void {
    this.showDetail.set(false);
    this.selected.set(null);
  }

  onSave(data: CreateCompraPayload, form: { setSaving: (v: boolean) => void; setError: (m: string | null) => void }): void {
    this.purchasesApi.create(data).subscribe({
      next: () => {
        this.closeForm();
        this.loadCompras();
      },
      error: (err) => {
        form.setSaving(false);
        form.setError((err as { error?: { message?: string } })?.error?.message ?? 'No se pudo registrar la compra.');
      },
    });
  }

  async onConfirmar(compra: Compra): Promise<void> {
    const confirmado = await this.dialog.confirm({
      title: 'Confirmar compra',
      message: `¿Confirmar la compra #${compra.idCompra}? Se ingresará el stock y los lotes.`,
      confirmText: 'Confirmar',
    });
    if (!confirmado) return;

    this.purchasesApi.confirmar(compra.idCompra).subscribe({
      next: () => {
        this.loadCompras();
        this.alertasService.refresh();
      },
      error: (err) =>
        alert(
          (err as { error?: { message?: string } })?.error?.message ?? 'No se pudo confirmar la compra.',
        ),
    });
  }

  async onCancelar(compra: Compra): Promise<void> {
    const confirmado = await this.dialog.confirm({
      title: 'Cancelar compra',
      message: `¿Cancelar la compra #${compra.idCompra}? Esta acción no se puede deshacer.`,
      confirmText: 'Cancelar compra',
      tone: 'danger',
    });
    if (!confirmado) return;

    this.purchasesApi.cancelar(compra.idCompra).subscribe({
      next: () => this.loadCompras(),
      error: (err) =>
        alert(
          (err as { error?: { message?: string } })?.error?.message ?? 'No se pudo cancelar la compra.',
        ),
    });
  }
}