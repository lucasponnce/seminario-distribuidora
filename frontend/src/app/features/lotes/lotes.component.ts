import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import { Lote } from '../../core/models/lote.model';
import { LotesApiService } from '../../core/services/lotes/lotes.api.service';
import { AuthService } from '../../core/auth/auth.service';
import { LoteFormComponent } from './lote-form.component';

@Component({
  selector: 'app-lotes',
  standalone: true,
  imports: [FormsModule, NgClass, LoteFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Lotes</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Gestione los lotes de producto y sus fechas de vencimiento.</p>
        </div>
        @if (!isReadOnly) {
          <button
            (click)="openCreate()"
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
              @for (lote of filteredLotes(); track lote.idLote) {
                <tr
                  class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]"
                  [ngClass]="!lote.activo ? 'bg-[#f6f5f5] text-[#8b8586]' : ''"
                >
                  <td class="px-3 py-4">
                    <div class="font-semibold">{{ lote.producto?.descripcion ?? 'Producto #' + lote.idProducto }}</div>
                    <div class="font-mono text-xs text-[#7e7576]">{{ lote.producto?.codigoInterno }}</div>
                  </td>
                  <td class="px-3 py-4 font-mono text-xs font-semibold">{{ lote.numeroLote }}</td>
                  <td class="px-3 py-4 text-right font-semibold">{{ lote.cantidad }}</td>
                  <td class="px-3 py-4 whitespace-nowrap">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="vencimientoClasses(lote)"
                    >
                      {{ formatFecha(lote.fechaVencimiento) }}
                    </span>
                  </td>
                  <td class="px-3 py-4">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="lote.activo ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-[#fff3e0] text-[#ef6c00]'"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [ngClass]="lote.activo ? 'bg-[#2e7d32]' : 'bg-[#ef6c00]'"
                      ></span>
                      {{ lote.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="px-3 py-4">
                    @if (!isReadOnly) {
                      <div class="flex items-center gap-1">
                        @if (lote.activo) {
                          <button
                            (click)="openEdit(lote)"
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
                            {{ lote.activo ? 'toggle_on' : 'toggle_off' }}
                          </span>
                        </button>
                        @if (lote.activo) {
                          <button
                            (click)="onDelete(lote)"
                            class="rounded p-1 text-[#4c4546] transition hover:bg-[#ffebee] hover:text-[#ba1a1a]"
                            aria-label="Eliminar"
                          >
                            <span class="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        }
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

  readonly isReadOnly = this.authService.getCurrentUser()?.role === 'administrador';
  readonly allLotes = signal<Lote[]>([]);
  readonly filteredLotes = signal<Lote[]>([]);
  searchTerm = '';
  estadoFilter = 'todos';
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
        if (estado === 'vencidos' && (l.activo ? status !== 'vencido' : true)) return false;
        if (estado === 'proximos' && (l.activo ? status !== 'proximo' : true)) return false;
        if (estado === 'vigentes' && (l.activo ? status !== 'vigente' : true)) return false;
        if (estado === 'inactivos' && l.activo) return false;
        return (
          l.numeroLote.toLowerCase().includes(term) ||
          (l.producto?.descripcion?.toLowerCase().includes(term) ?? false) ||
          (l.producto?.codigoInterno?.toLowerCase().includes(term) ?? false)
        );
      }
    );
    if (estado === 'todos') {
      result = result.sort((a, b) => {
        const aInactivo = a.activo ? 0 : 1;
        const bInactivo = b.activo ? 0 : 1;
        if (aInactivo !== bInactivo) return aInactivo - bInactivo;
        if (!a.activo) return 0;
        return this.vencimientoRank(a) - this.vencimientoRank(b);
      });
    } else {
      result = result.sort((a, b) => Number(b.activo) - Number(a.activo));
    }
    this.filteredLotes.set(result);
  }

  vencimientoStatus(lote: Lote): 'vencido' | 'proximo' | 'vigente' | 'sin-fecha' {
    if (!lote.fechaVencimiento) {
      return 'sin-fecha';
    }
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const vencimiento = new Date(lote.fechaVencimiento.slice(0, 10));
    const dias = this.diasHastaVencimiento(vencimiento, hoy);
    if (dias < 0) {
      return 'vencido';
    }
    if (dias <= 30) {
      return 'proximo';
    }
    return 'vigente';
  }

  private vencimientoRank(lote: Lote): number {
    switch (this.vencimientoStatus(lote)) {
      case 'vigente':
        return 0;
      case 'proximo':
        return 1;
      case 'vencido':
        return 2;
      default:
        return 3;
    }
  }

  private diasHastaVencimiento(vencimiento: Date, hoy: Date): number {
    return Math.floor((vencimiento.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  }

  formatFecha(value: string): string {
    if (!value) return '—';
    const iso = value.slice(0, 10);
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  vencimientoClasses(lote: Lote): string {
    switch (this.vencimientoStatus(lote)) {
      case 'vencido':
        return 'bg-[#ffebee] text-[#ba1a1a]';
      case 'proximo':
        return 'bg-[#fff3e0] text-[#ef6c00]';
      case 'vigente':
        return 'bg-[#e8f5e9] text-[#2e7d32]';
      default:
        return 'bg-[#f3f3f3] text-[#4c4546]';
    }
  }

  openCreate(): void {
    this.editingLote = null;
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEdit(lote: Lote): void {
    this.editingLote = lote;
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingLote = null;
  }

  onSave(data: Omit<Lote, 'idLote' | 'fechaAlta' | 'producto'>): void {
    this.formError.set(null);
    const { activo: _activo, ...payload } = data;
    if (this.editingLote) {
      this.lotesApi
        .update(this.editingLote.idLote, { ...payload, activo: data.activo })
        .subscribe({
          next: () => {
            this.closeForm();
            this.loadLotes();
          },
          error: (err) => this.handleError(err),
        });
    } else {
      this.lotesApi.create(payload).subscribe({
        next: () => {
          this.closeForm();
          this.loadLotes();
        },
        error: (err) => this.handleError(err),
      });
    }
  }

  private handleError(err: unknown): void {
    const message = (err as { error?: { message?: string } })?.error?.message;
    this.formError.set(message ?? 'No se pudo guardar el lote.');
  }

  toggleActivo(lote: Lote): void {
    this.lotesApi
      .update(lote.idLote, { activo: !lote.activo })
      .subscribe(() => this.loadLotes());
  }

  onDelete(lote: Lote): void {
    if (confirm(`¿Está seguro de eliminar el lote "${lote.numeroLote}"?`)) {
      this.lotesApi.delete(lote.idLote).subscribe({
        next: () => this.loadLotes(),
        error: (err) =>
          alert(
            (err as { error?: { message?: string } })?.error?.message ??
              'No se pudo eliminar el lote.',
          ),
      });
    }
  }
}