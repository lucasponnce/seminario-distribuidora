import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import { Cliente, CondicionIva } from '../../core/models/cliente.model';
import { CustomersService } from './customers.service';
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
        <div class="mb-5">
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
              @for (cliente of filteredClients; track cliente.idCliente) {
                <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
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
                      <button
                        (click)="openEdit(cliente)"
                        class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                        aria-label="Editar"
                      >
                        <span class="material-symbols-outlined text-[18px]">edit</span>
                      </button>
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
                      <button
                        (click)="onDelete(cliente)"
                        class="rounded p-1 text-[#4c4546] transition hover:bg-[#ffebee] hover:text-[#ba1a1a]"
                        aria-label="Eliminar"
                      >
                        <span class="material-symbols-outlined text-[18px]">delete</span>
                      </button>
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

      @if (showForm) {
        <app-customer-form
          [cliente]="editingCliente"
          (save)="onSave($event)"
          (cancel)="closeForm()"
        ></app-customer-form>
      }
    </section>
  `,
})
export class CustomersComponent implements OnInit {
  private readonly customersService = inject(CustomersService);

  allClients: Cliente[] = [];
  filteredClients: Cliente[] = [];
  searchTerm = '';
  showForm = false;
  editingCliente: Cliente | null = null;

  ngOnInit(): void {
    this.customersService.getAll().subscribe((clientes) => {
      this.allClients = clientes;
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
    this.filteredClients = this.allClients.filter(
      (c) =>
        c.razonSocial.toLowerCase().includes(term) ||
        c.cuit.toLowerCase().includes(term) ||
        (c.email?.toLowerCase().includes(term) ?? false)
    );
  }

  openCreate(): void {
    this.editingCliente = null;
    this.showForm = true;
  }

  openEdit(cliente: Cliente): void {
    this.editingCliente = cliente;
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingCliente = null;
  }

  onSave(data: Omit<Cliente, 'idCliente'>): void {
    try {
      if (this.editingCliente) {
        this.customersService.update(this.editingCliente.idCliente, data).subscribe({
          next: () => this.closeForm(),
          error: (err) => console.error(err),
        });
      } else {
        this.customersService.create(data).subscribe({
          next: () => this.closeForm(),
          error: (err) => console.error(err),
        });
      }
    } catch (err: any) {
      console.error(err.message);
    }
  }

  toggleActivo(cliente: Cliente): void {
    this.customersService.toggleActivo(cliente.idCliente).subscribe();
  }

  onDelete(cliente: Cliente): void {
    if (confirm(`¿Está seguro de eliminar al cliente "${cliente.razonSocial}"?`)) {
      this.customersService.delete(cliente.idCliente).subscribe();
    }
  }
}
