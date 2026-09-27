import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import { Proveedor, CondicionIvaProveedor } from '../../core/models/proveedor.model';
import { ProvidersApiService } from '../../core/services/providers/providers.api.service';
import { ProviderFormComponent } from './provider-form.component';

@Component({
  selector: 'app-providers',
  standalone: true,
  imports: [FormsModule, NgClass, ProviderFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Proveedores</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Gestione proveedores, cervecerías y distribuidores.</p>
        </div>
        <button
          (click)="openCreate()"
          class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
        >
          <span class="material-symbols-outlined text-sm">add</span>
          Nuevo proveedor
        </button>
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterProviders()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar proveedores..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterProviders()"
            class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
          >
            <option value="todos">Todos</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
          </select>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Razón social</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">CUIT</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Email</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Teléfono</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Dirección</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Condición IVA</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                <th class="w-32 px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-sm text-[#1b1b1b]">
              @for (proveedor of filteredProviders(); track proveedor.idProveedor) {
                <tr
                  class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]"
                  [ngClass]="!proveedor.activo ? 'bg-[#f6f5f5] text-[#8b8586]' : ''"
                >
                  <td class="px-4 py-4 font-semibold">{{ proveedor.razonSocial }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ proveedor.cuit }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ proveedor.email || '—' }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ proveedor.telefono || '—' }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ proveedor.direccion || '—' }}</td>
                  <td class="px-4 py-4">
                    <span class="inline-flex items-center rounded-full bg-[#f3f3f3] px-2.5 py-1 text-[11px] font-semibold text-[#4c4546]">
                      {{ condicionIvaLabel(proveedor.condicionIva) }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="proveedor.activo ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-[#fff3e0] text-[#ef6c00]'"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [ngClass]="proveedor.activo ? 'bg-[#2e7d32]' : 'bg-[#ef6c00]'"
                      ></span>
                      {{ proveedor.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <div class="flex items-center gap-1">
                      @if (proveedor.activo) {
                        <button
                          (click)="openEdit(proveedor)"
                          class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                          aria-label="Editar"
                        >
                          <span class="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                      }
                      <button
                        (click)="toggleActivo(proveedor)"
                        class="rounded p-1 transition hover:bg-[#f3f3f3]"
                        [ngClass]="proveedor.activo ? 'text-[#ef6c00]' : 'text-[#2e7d32]'"
                        [attr.aria-label]="proveedor.activo ? 'Desactivar' : 'Activar'"
                      >
                        <span class="material-symbols-outlined text-[18px]">
                          {{ proveedor.activo ? 'toggle_on' : 'toggle_off' }}
                        </span>
                      </button>
                      @if (proveedor.activo) {
                        <button
                          (click)="onDelete(proveedor)"
                          class="rounded p-1 text-[#4c4546] transition hover:bg-[#ffebee] hover:text-[#ba1a1a]"
                          aria-label="Eliminar"
                        >
                          <span class="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="8" class="px-4 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron proveedores.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showForm()) {
        <app-provider-form
          [proveedor]="editingProveedor"
          [serverError]="formError()"
          (save)="onSave($event)"
          (cancel)="closeForm()"
        ></app-provider-form>
      }
    </section>
  `,
})
export class ProvidersComponent implements OnInit {
  private readonly providersApi = inject(ProvidersApiService);

  readonly allProviders = signal<Proveedor[]>([]);
  readonly filteredProviders = signal<Proveedor[]>([]);
  searchTerm = '';
  estadoFilter = 'todos';
  showForm = signal(false);
  editingProveedor: Proveedor | null = null;
  formError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadProviders();
  }

  loadProviders(): void {
    this.providersApi.getAll().subscribe((proveedores) => {
      this.allProviders.set(proveedores);
      this.filterProviders();
    });
  }

  condicionIvaLabel(value: CondicionIvaProveedor): string {
    const labels: Record<CondicionIvaProveedor, string> = {
      RESPONSABLE_INSCRIPTO: 'Resp. Inscripto',
      MONOTRIBUTISTA: 'Monotributista',
      EXENTO: 'Exento',
    };
    return labels[value];
  }

  filterProviders(): void {
    const term = this.searchTerm.toLowerCase();
    const estado = this.estadoFilter;
    this.filteredProviders.set(this.allProviders().filter(
      (p) => {
        if (estado === 'activos' && !p.activo) return false;
        if (estado === 'inactivos' && p.activo) return false;
        return (
          p.razonSocial.toLowerCase().includes(term) ||
          p.cuit.toLowerCase().includes(term) ||
          (p.email?.toLowerCase().includes(term) ?? false)
        );
      }
    ).sort(
      (a, b) => Number(b.activo) - Number(a.activo) || a.razonSocial.localeCompare(b.razonSocial),
    ));
  }

  openCreate(): void {
    this.editingProveedor = null;
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEdit(proveedor: Proveedor): void {
    this.editingProveedor = proveedor;
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingProveedor = null;
  }

  onSave(data: Omit<Proveedor, 'idProveedor' | 'activo'>): void {
    try {
      if (this.editingProveedor) {
        this.providersApi.update(this.editingProveedor.idProveedor, data).subscribe({
          next: () => {
            this.closeForm();
            this.loadProviders();
          },
          error: (err) => this.handleError(err),
        });
      } else {
        this.providersApi.create(data).subscribe({
          next: () => {
            this.closeForm();
            this.loadProviders();
          },
          error: (err) => this.handleError(err),
        });
      }
    } catch (err: any) {
      console.error(err.message);
      this.formError.set('No se pudo guardar el proveedor.');
    }
  }

  private handleError(err: unknown): void {
    const message = (err as { error?: { message?: string } })?.error?.message;
    this.formError.set(message ?? 'No se pudo guardar el proveedor.');
  }

  toggleActivo(proveedor: Proveedor): void {
    this.providersApi
      .update(proveedor.idProveedor, { activo: !proveedor.activo })
      .subscribe(() => this.loadProviders());
  }

  onDelete(proveedor: Proveedor): void {
    if (confirm(`¿Está seguro de eliminar al proveedor "${proveedor.razonSocial}"?`)) {
      this.providersApi.delete(proveedor.idProveedor).subscribe({
        next: () => this.loadProviders(),
        error: (err) =>
          alert(
            (err as { error?: { message?: string } })?.error?.message ??
              'No se pudo eliminar el proveedor.',
          ),
      });
    }
  }
}
