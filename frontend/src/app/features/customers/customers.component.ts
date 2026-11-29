import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { Cliente, condicionIvaLabel } from '../../core/models/cliente.model';
import { ClientsApiService } from '../../core/services/clients/clients.api.service';
import { DialogService } from '../../core/services/dialog/dialog.service';
import { extractErrorMessage } from '../../core/utils/api-error.util';
import { toggleEntidadActiva } from '../../core/utils/crud.util';
import { filtrarEntidades } from '../../core/utils/filter.util';
import { StatusBadgeComponent } from '../shared/status-badge/status-badge.component';
import { PaginationComponent } from '../shared/pagination/pagination.component';
import { CustomerFormComponent } from './customer-form.component';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [FormsModule, NgClass, StatusBadgeComponent, PaginationComponent, CustomerFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Clientes</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Gestione compradores mayoristas y socios minoristas.</p>
        </div>
        <button
          (click)="openForm()"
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
              @for (cliente of pagedClients(); track cliente.idCliente) {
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
                    <app-status-badge
                      [label]="cliente.activo ? 'Activo' : 'Inactivo'"
                      [tone]="cliente.activo ? 'success' : 'warning'"
                    />
                  </td>
                  <td class="px-4 py-4">
                    <div class="flex items-center gap-1">
                      @if (cliente.activo) {
                        <button
                          (click)="openForm(cliente)"
                          class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                          aria-label="Editar"
                        >
                          <span class="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                      }
                      @if (canDelete) {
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

        <app-pagination
          [total]="filteredClients().length"
          [page]="page()"
          [limit]="pageSize"
          unitLabel="clientes"
          (pageChange)="page.set($event)"
        />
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
  private readonly dialog = inject(DialogService);
  private readonly authService = inject(AuthService);

  readonly canDelete = this.authService.getCurrentUser()?.role === 'administrador';

  readonly allClients = signal<Cliente[]>([]);
  readonly filteredClients = signal<Cliente[]>([]);
  page = signal(1);
  readonly pageSize = 20;

  readonly pagedClients = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredClients().slice(start, start + this.pageSize);
  });
  searchTerm = '';
  estadoFilter = "todos";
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

  condicionIvaLabel(value: Cliente['condicionIva']): string {
    return condicionIvaLabel(value, true);
  }

  filterClients(): void {
    this.filteredClients.set(
      filtrarEntidades(
        this.allClients(),
        this.searchTerm,
        this.estadoFilter,
        (c) => [c.razonSocial, c.cuit, c.email],
        (a, b) => a.razonSocial.localeCompare(b.razonSocial),
      ),
    );
    this.page.set(1);
  }

  openForm(cliente: Cliente | null = null): void {
    this.editingCliente = cliente;
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingCliente = null;
  }

  onSave(data: Omit<Cliente, "idCliente" | "activo">): void {
    const req$ = this.editingCliente
      ? this.clientsApi.update(this.editingCliente.idCliente, data)
      : this.clientsApi.create(data);

    req$.subscribe({
      next: () => {
        this.closeForm();
        this.loadClients();
      },
      error: (err) => this.formError.set(extractErrorMessage(err, "No se pudo guardar el cliente.")),
    });
  }

  toggleActivo(cliente: Cliente): Promise<void> {
    return toggleEntidadActiva(this.dialog, {
      activo: cliente.activo,
      confirmTitle: "Dar de baja cliente",
      confirmMessage: `¿Está seguro de dar de baja al cliente "${cliente.razonSocial}"?`,
      request$: () => this.clientsApi.update(cliente.idCliente, { activo: !cliente.activo }),
      onSuccess: () => this.loadClients(),
      errorFallback: "No se pudo actualizar el cliente.",
    });
  }
}