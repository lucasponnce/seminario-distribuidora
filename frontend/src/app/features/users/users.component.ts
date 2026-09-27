import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import { Usuario, RolUsuario } from '../../core/models/usuario.model';
import { UsersApiService } from '../../core/services/users/users.api.service';
import { UserFormComponent, UserSubmitEvent } from './user-form.component';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [FormsModule, NgClass, UserFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Usuarios</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Gestione los usuarios y roles de acceso al sistema.</p>
        </div>
        <button
          (click)="openCreate()"
          class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
        >
          <span class="material-symbols-outlined text-sm">add</span>
          Nuevo usuario
        </button>
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterUsers()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar usuarios..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterUsers()"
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
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Nombre</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Username</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Email</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Rol</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                <th class="w-32 px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-sm text-[#1b1b1b]">
              @for (user of filteredUsers(); track user.idUsuario) {
                <tr
                  class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]"
                  [ngClass]="!user.activo ? 'bg-[#f6f5f5] text-[#8b8586]' : ''"
                >
                  <td class="px-4 py-4 font-semibold">{{ user.nombre }} {{ user.apellido }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ user.username }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ user.email }}</td>
                  <td class="px-4 py-4">
                    <span class="inline-flex items-center rounded-full bg-[#f3f3f3] px-2.5 py-1 text-[11px] font-semibold text-[#4c4546]">
                      {{ rolLabel(user.rol) }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="user.activo ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-[#fff3e0] text-[#ef6c00]'"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [ngClass]="user.activo ? 'bg-[#2e7d32]' : 'bg-[#ef6c00]'"
                      ></span>
                      {{ user.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <div class="flex items-center gap-1">
                      @if (user.activo) {
                        <button
                          (click)="openEdit(user)"
                          class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                          aria-label="Editar"
                        >
                          <span class="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                      }
                      <button
                        (click)="toggleActivo(user)"
                        class="rounded p-1 transition hover:bg-[#f3f3f3]"
                        [ngClass]="user.activo ? 'text-[#ef6c00]' : 'text-[#2e7d32]'"
                        [attr.aria-label]="user.activo ? 'Desactivar' : 'Activar'"
                      >
                        <span class="material-symbols-outlined text-[18px]">
                          {{ user.activo ? 'toggle_on' : 'toggle_off' }}
                        </span>
                      </button>
                      @if (user.activo) {
                        <button
                          (click)="onDelete(user)"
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
                  <td colspan="6" class="px-4 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron usuarios.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showForm()) {
        <app-user-form
          [usuario]="editingUsuario"
          [serverError]="formError()"
          (save)="onSave($event)"
          (cancel)="closeForm()"
        ></app-user-form>
      }
    </section>
  `,
})
export class UsersComponent implements OnInit {
  private readonly usersApi = inject(UsersApiService);

  readonly allUsers = signal<Usuario[]>([]);
  readonly filteredUsers = signal<Usuario[]>([]);
  searchTerm = '';
  estadoFilter = 'todos';
  showForm = signal(false);
  editingUsuario: Usuario | null = null;
  formError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.usersApi.getAll().subscribe((users) => {
      this.allUsers.set(users);
      this.filterUsers();
    });
  }

  filterUsers(): void {
    const term = this.searchTerm.toLowerCase();
    const estado = this.estadoFilter;
    this.filteredUsers.set(
      this.allUsers()
        .filter(
          (u) => {
            if (estado === 'activos' && !u.activo) return false;
            if (estado === 'inactivos' && u.activo) return false;
            return (
              `${u.nombre} ${u.apellido}`.toLowerCase().includes(term) ||
              u.username.toLowerCase().includes(term) ||
              u.email.toLowerCase().includes(term)
            );
          }
        )
        .sort(
          (a, b) =>
            Number(b.activo) - Number(a.activo) ||
            `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`),
        )
    );
  }

  rolLabel(value: RolUsuario): string {
    const labels: Record<RolUsuario, string> = {
      ADMINISTRADOR: 'Administrador',
      VENDEDOR: 'Vendedor',
      ENCARGADO_STOCK: 'Encargado de Stock',
      ENCARGADO_DEVOLUCION: 'Encargado de Devoluciones',
    };
    return labels[value];
  }

  openCreate(): void {
    this.editingUsuario = null;
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEdit(user: Usuario): void {
    this.editingUsuario = user;
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingUsuario = null;
  }

  onSave(event: UserSubmitEvent): void {
    this.formError.set(null);
    if (event.modo === 'crear') {
      this.usersApi.create(event.data).subscribe({
        next: () => {
          this.closeForm();
          this.loadUsers();
        },
        error: (err) => this.handleError(err),
      });
    } else {
      this.usersApi.update(this.editingUsuario!.idUsuario, event.data).subscribe({
        next: () => {
          this.closeForm();
          this.loadUsers();
        },
        error: (err) => this.handleError(err),
      });
    }
  }

  private handleError(err: unknown): void {
    const message = (err as { error?: { message?: string } })?.error?.message;
    this.formError.set(message ?? 'No se pudo guardar el usuario.');
  }

  toggleActivo(user: Usuario): void {
    this.usersApi
      .update(user.idUsuario, { activo: !user.activo })
      .subscribe(() => this.loadUsers());
  }

  onDelete(user: Usuario): void {
    if (confirm(`¿Está seguro de eliminar al usuario "${user.username}"?`)) {
      this.usersApi.delete(user.idUsuario).subscribe({
        next: () => this.loadUsers(),
        error: (err) =>
          alert(
            (err as { error?: { message?: string } })?.error?.message ??
              'No se pudo eliminar el usuario.',
          ),
      });
    }
  }
}