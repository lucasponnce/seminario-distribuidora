import { Component, computed, inject, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass } from "@angular/common";

import { Lote, LoteFormPayload } from "../../core/models/lote.model";
import { LotesApiService } from "../../core/services/lotes/lotes.api.service";
import { DialogService } from "../../core/services/dialog/dialog.service";
import { AuthService } from "../../core/auth/auth.service";
import { extractErrorMessage } from "../../core/utils/api-error.util";
import { toggleEntidadActiva } from "../../core/utils/crud.util";
import { BadgeTone, StatusBadgeComponent, toneForEstado } from "../shared/status-badge/status-badge.component";
import { PaginationComponent } from "../shared/pagination/pagination.component";
import { LoteFormComponent } from "./lote-form.component";

@Component({
  selector: "app-lotes",
  standalone: true,
  imports: [FormsModule, DatePipe, NgClass, StatusBadgeComponent, PaginationComponent, LoteFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Lotes</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Partidas por producto con stock y vencimiento</p>
        </div>
        @if (!isReadOnly) {
          <button
            (click)="openForm()"
            class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
          >
            <span class="material-symbols-outlined text-sm">add</span>
            Nuevo lote
          </button>
        }
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterLotes()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar lotes..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterLotes()"
            class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
          >
            <option value="todos">Todos</option>
            <option value="vencidos">Vencidos</option>
            <option value="proximos">Próx. a vencer</option>
            <option value="vigentes">Vigentes</option>
            <option value="inactivos">Inactivos</option>
          </select>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">N.º de lote</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Cantidad</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Vencimiento</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                @if (!isReadOnly) {
                  <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
                }
              </tr>
            </thead>
            <tbody class="text-[#1b1b1b]">
              @for (lote of pagedLotes(); track lote.idLote) {
                <tr
                  class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]"
                  [ngClass]="!lote.activo ? 'bg-[#f6f5f5] text-[#8b8586]' : ''"
                >
                  <td class="px-3 py-4">
                    <div class="font-semibold">{{ lote.producto?.descripcion ?? "Producto #" + lote.idProducto }}</div>
                    <div class="font-mono text-xs text-[#7e7576]">{{ lote.producto?.codigoInterno }}</div>
                  </td>
                  <td class="px-3 py-4 font-mono text-xs font-semibold">{{ lote.numeroLote }}</td>
                  <td class="px-3 py-4 text-right font-semibold">{{ lote.cantidad }}</td>
                  <td class="px-3 py-4 whitespace-nowrap">
                    <app-status-badge
                      [label]="(lote.fechaVencimiento | date:'dd/MM/yyyy':'UTC') ?? '—'"
                      [tone]="vencimientoTone(lote)"
                      [dot]="false"
                    />
                  </td>
                  <td class="px-3 py-4">
                    <app-status-badge
                      [label]="lote.activo ? 'Activo' : 'Inactivo'"
                      [tone]="lote.activo ? 'success' : 'warning'"
                    />
                  </td>
                  <td class="px-3 py-4">
                    @if (!isReadOnly) {
                      <div class="flex items-center gap-1">
                        @if (lote.activo) {
                          <button
                            (click)="openForm(lote)"
                            class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                            aria-label="Editar"
                          >
                            <span class="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                        }
                        <button
                          (click)="toggleActivo(lote)"
                          class="rounded p-1 transition hover:bg-[#f3f3f3]"
                          [ngClass]="lote.activo ? 'text-[#ef6c00]' : 'text-[#2e7d32]'"
                          [attr.aria-label]="lote.activo ? 'Desactivar' : 'Activar'"
                        >
                          <span class="material-symbols-outlined text-[18px]">
                            {{ lote.activo ? "toggle_on" : "toggle_off" }}
                          </span>
                        </button>
                      </div>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="isReadOnly ? 5 : 6" class="px-3 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron lotes.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination
          [total]="filteredLotes().length"
          [page]="page()"
          [limit]="pageSize"
          unitLabel="lotes"
          (pageChange)="page.set($event)"
        />
      </div>

      @if (showForm()) {
        <app-lote-form
          [lote]="editingLote"
          [serverError]="formError()"
          (save)="onSave($event)"
          (cancel)="closeForm()"
        ></app-lote-form>
      }
    </section>
  `,
})
export class LotesComponent implements OnInit {
  private readonly lotesApi = inject(LotesApiService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(DialogService);

  readonly isReadOnly = this.authService.getCurrentUser()?.role === "administrador";
  readonly allLotes = signal<Lote[]>([]);
  readonly filteredLotes = signal<Lote[]>([]);
  page = signal(1);
  readonly pageSize = 20;

  readonly pagedLotes = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredLotes().slice(start, start + this.pageSize);
  });
  searchTerm = "";
  estadoFilter = "todos";
  showForm = signal(false);
  editingLote: Lote | null = null;
  formError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadLotes();
  }

  loadLotes(): void {
    this.lotesApi.getAll().subscribe((lotes) => {
      this.allLotes.set(lotes);
      this.filterLotes();
    });
  }

  filterLotes(): void {
    const term = this.searchTerm.toLowerCase();
    const estado = this.estadoFilter;
    let result = this.allLotes().filter(
      (l) => {
        const status = this.vencimientoStatus(l);
        if (estado === "vencidos" && (l.activo ? status !== "vencido" : true)) return false;
        if (estado === "proximos" && (l.activo ? status !== "proximo" : true)) return false;
        if (estado === "vigentes" && (l.activo ? status !== "vigente" : true)) return false;
        if (estado === "inactivos" && l.activo) return false;
        return (
          l.numeroLote.toLowerCase().includes(term) ||
          (l.producto?.descripcion?.toLowerCase().includes(term) ?? false) ||
          (l.producto?.codigoInterno?.toLowerCase().includes(term) ?? false)
        );
      }
    );
    if (estado === "todos") {
      result = result.sort((a, b) => {
        const aInactivo = a.activo ? 0 : 1;
        const bInactivo = b.activo ? 0 : 1;
        if (aInactivo !== bInactivo) return aInactivo - bInactivo;
        if (!a.activo) return a.numeroLote.localeCompare(b.numeroLote);
        return this.vencimientoRank(a) - this.vencimientoRank(b);
      });
    } else {
      result = result.sort((a, b) => Number(b.activo) - Number(a.activo));
    }
    this.filteredLotes.set(result);
    this.page.set(1);
  }

  vencimientoStatus(lote: Lote): "vencido" | "proximo" | "vigente" | "sin-fecha" {
    if (!lote.fechaVencimiento) return "sin-fecha";
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const vencimiento = new Date(lote.fechaVencimiento.slice(0, 10));
    const dias = Math.floor((vencimiento.getTime() - hoy.getTime()) / 86400000);
    return dias < 0 ? "vencido" : dias <= 30 ? "proximo" : "vigente";
  }

  private vencimientoRank(lote: Lote): number {
    const ranks: Record<string, number> = { vigente: 0, proximo: 1, vencido: 2 };
    return ranks[this.vencimientoStatus(lote)] ?? 3;
  }

  vencimientoTone(lote: Lote): BadgeTone {
    return toneForEstado(this.vencimientoStatus(lote));
  }

  openForm(lote: Lote | null = null): void {
    this.editingLote = lote;
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingLote = null;
  }

  onSave(data: LoteFormPayload): void {
    this.formError.set(null);
    const req$ = this.editingLote
      ? this.lotesApi.update(this.editingLote.idLote, {
          numeroLote: data.numeroLote,
          fechaVencimiento: data.fechaVencimiento,
        })
      : this.lotesApi.create({
          idProducto: data.idProducto!,
          numeroLote: data.numeroLote,
          fechaVencimiento: data.fechaVencimiento,
        });

    req$.subscribe({
      next: () => {
        this.closeForm();
        this.loadLotes();
      },
      error: (err) => this.formError.set(extractErrorMessage(err, "No se pudo guardar el lote.")),
    });
  }

  toggleActivo(lote: Lote): Promise<void> {
    return toggleEntidadActiva(this.dialog, {
      activo: lote.activo,
      confirmTitle: "Dar de baja lote",
      confirmMessage: `¿Está seguro de dar de baja el lote "${lote.numeroLote}"?`,
      request$: () => this.lotesApi.update(lote.idLote, { activo: !lote.activo }),
      onSuccess: () => this.loadLotes(),
      errorFallback: "No se pudo actualizar el lote.",
    });
  }
}
