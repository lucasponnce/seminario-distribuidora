import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import { Cliente, CondicionIva } from '../../core/models/cliente.model';
import { ClientsApiService } from '../../core/services/clients/clients.api.service';
import { CustomerFormComponent } from './customer-form.component';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [FormsModule, NgClass, CustomerFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Clientes</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Gestione compradores mayoristas y socios minoristas.</p>
        </div>
        <button
          (click)="openCreate()"
          class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
        >
          <span class="material-symbols-outlined text-sm">add</span>
          Nuevo cliente
        </button>
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterClients()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar clientes..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterClients()"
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
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Provincia</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Condición IVA</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                <th class="w-32 px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-sm text-[#1b1b1b]">
              @for (cliente of filteredClients(); track cliente.idCliente) {
                <tr
                  class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]"
                  [ngClass]="!cliente.activo ? 'bg-[#f6f5f5] text-[#8b8586]' : ''"
                >
                  <td class="px-4 py-4 font-semibold">{{ cliente.razonSocial }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ cliente.cuit }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ cliente.email || '—' }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ cliente.telefono || '—' }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ cliente.provincia || '—' }}</td>
                  <td class="px-4 py-4">
                    <span class="inline-flex items-center rounded-full bg-[#f3f3f3] px-2.5 py-1 text-[11px] font-semibold text-[#4c4546]">
                      {{ condicionIvaLabel(cliente.condicionIva) }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="cliente.activo ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-[#fff3e0] text-[#ef6c00]'"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [ngClass]="cliente.activo ? 'bg-[#2e7d32]' : 'bg-[#ef6c00]'"
                      ></span>
                      {{ cliente.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <div class="flex items-center gap-1">
                      @if (cliente.activo) {
                        <button
                          (click)="openEdit(cliente)"
                          class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                          aria-label="Editar"
                        >
                          <span class="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                      }
                      <button
                        (click)="toggleActivo(cliente)"
                        class="rounded p-1 transition hover:bg-[#f3f3f3]"
                        [ngClass]="cliente.activo ? 'text-[#ef6c00]' : 'text-[#2e7d32]'"
                        [attr.aria-label]="cliente.activo ? 'Desactivar' : 'Activar'"
                      >
                        <span class="material-symbols-outlined text-[18px]">
                          {{ cliente.activo ? 'toggle_on' : 'toggle_off' }}
                        </span>
                      </button>
                      @if (cliente.activo) {
                        <button
                          (click)="onDelete(cliente)"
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
                    No se encontraron clientes.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showForm()) {
        <app-customer-form
          [cliente]="editingCliente"
          [serverError]="formError()"
          (save)="onSave($event)"
          (cancel)="closeForm()"
        ></app-customer-form>
      }
    </section>
  `,
})
export class CustomersComponent implements OnInit {
  private readonly clientsApi = inject(ClientsApiService);

  readonly allClients = signal<Cliente[]>([]);
  readonly filteredClients = signal<Cliente[]>([]);
  searchTerm = '';
  estadoFilter = 'todos';
  showForm = signal(false);
  editingCliente: Cliente | null = null;
  formError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadClients();
  }

  loadClients(): void {
    this.clientsApi.getAll().subscribe((clientes) => {
      this.allClients.set(clientes);
      this.filterClients();
    });
  }

  condicionIvaLabel(value: CondicionIva): string {
    const labels: Record<CondicionIva, string> = {
      RESPONSABLE_INSCRIPTO: 'Resp. Inscripto',
      MONOTRIBUTISTA: 'Monotributista',
      EXENTO: 'Exento',
      CONSUMIDOR_FINAL: 'Consumidor Final',
    };
    return labels[value];
  }

  filterClients(): void {
    const term = this.searchTerm.toLowerCase();
    const estado = this.estadoFilter;
    this.filteredClients.set(this.allClients().filter(
      (c) => {
        if (estado === 'activos' && !c.activo) return false;
        if (estado === 'inactivos' && c.activo) return false;
        return (
          c.razonSocial.toLowerCase().includes(term) ||
          c.cuit.toLowerCase().includes(term) ||
          (c.email?.toLowerCase().includes(term) ?? false)
        );
      }
    ).sort(
      (a, b) => Number(b.activo) - Number(a.activo) || a.razonSocial.localeCompare(b.razonSocial),
    ));
  }

  openCreate(): void {
    this.editingCliente = null;
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEdit(cliente: Cliente): void {
    this.editingCliente = cliente;
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingCliente = null;
  }

  onSave(data: Omit<Cliente, 'idCliente' | 'activo'>): void {
    try {
      if (this.editingCliente) {
        this.clientsApi.update(this.editingCliente.idCliente, data).subscribe({
          next: () => {
            this.closeForm();
            this.loadClients();
          },
          error: (err) => this.handleError(err),
        });
      } else {
        this.clientsApi.create(data).subscribe({
          next: () => {
            this.closeForm();
            this.loadClients();
          },
          error: (err) => this.handleError(err),
        });
      }
    } catch (err: any) {
      console.error(err.message);
      this.formError.set('No se pudo guardar el cliente.');
    }
  }

  private handleError(err: unknown): void {
    const message = (err as { error?: { message?: string } })?.error?.message;
    this.formError.set(message ?? 'No se pudo guardar el cliente.');
  }

  toggleActivo(cliente: Cliente): void {
    this.clientsApi
      .update(cliente.idCliente, { activo: !cliente.activo })
      .subscribe(() => this.loadClients());
  }

  onDelete(cliente: Cliente): void {
    if (confirm(`¿Está seguro de eliminar al cliente "${cliente.razonSocial}"?`)) {
      this.clientsApi.delete(cliente.idCliente).subscribe({
        next: () => this.loadClients(),
        error: (err) =>
          alert(
            (err as { error?: { message?: string } })?.error?.message ??
              'No se pudo eliminar el cliente.',
          ),
      });
    }
  }
}
