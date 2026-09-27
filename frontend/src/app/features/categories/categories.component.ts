import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import { Categoria } from '../../core/models/categoria.model';
import { CategoriesApiService } from '../../core/services/categories/categories.api.service';
import { CategoryFormComponent } from './category-form.component';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [FormsModule, NgClass, CategoryFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Categorías</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Gestione las categorías de productos de la distribuidora.</p>
        </div>
        <button
          (click)="openCreate()"
          class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
        >
          <span class="material-symbols-outlined text-sm">add</span>
          Nueva categoría
        </button>
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterCategories()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar categorías..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterCategories()"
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
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Descripción</th>
                <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                <th class="w-32 px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-sm text-[#1b1b1b]">
              @for (cat of filteredCategories(); track cat.idCategoria) {
                <tr
                  class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]"
                  [ngClass]="!cat.activo ? 'bg-[#f6f5f5] text-[#8b8586]' : ''"
                >
                  <td class="px-4 py-4 font-semibold">{{ cat.nombre }}</td>
                  <td class="px-4 py-4 text-[#4c4546]">{{ cat.descripcion || '—' }}</td>
                  <td class="px-4 py-4">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="cat.activo ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-[#fff3e0] text-[#ef6c00]'"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [ngClass]="cat.activo ? 'bg-[#2e7d32]' : 'bg-[#ef6c00]'"
                      ></span>
                      {{ cat.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="px-4 py-4">
                    <div class="flex items-center gap-1">
                      @if (cat.activo) {
                        <button
                          (click)="openEdit(cat)"
                          class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                          aria-label="Editar"
                        >
                          <span class="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                      }
                      <button
                        (click)="toggleActivo(cat)"
                        class="rounded p-1 transition hover:bg-[#f3f3f3]"
                        [ngClass]="cat.activo ? 'text-[#ef6c00]' : 'text-[#2e7d32]'"
                        [attr.aria-label]="cat.activo ? 'Desactivar' : 'Activar'"
                      >
                        <span class="material-symbols-outlined text-[18px]">
                          {{ cat.activo ? 'toggle_on' : 'toggle_off' }}
                        </span>
                      </button>
                      @if (cat.activo) {
                        <button
                          (click)="onDelete(cat)"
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
                  <td colspan="4" class="px-4 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron categorías.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showForm()) {
        <app-category-form
          [categoria]="editingCategoria"
          [serverError]="formError()"
          (save)="onSave($event)"
          (cancel)="closeForm()"
        ></app-category-form>
      }
    </section>
  `,
})
export class CategoriesComponent implements OnInit {
  private readonly categoriesApi = inject(CategoriesApiService);

  readonly allCategories = signal<Categoria[]>([]);
  readonly filteredCategories = signal<Categoria[]>([]);
  searchTerm = '';
  estadoFilter = 'todos';
  showForm = signal(false);
  editingCategoria: Categoria | null = null;
  formError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoriesApi.getAll().subscribe((cats) => {
      this.allCategories.set(cats);
      this.filterCategories();
    });
  }

  filterCategories(): void {
    const term = this.searchTerm.toLowerCase();
    const estado = this.estadoFilter;
    this.filteredCategories.set(this.allCategories().filter(
      (cat) => {
        if (estado === 'activos' && !cat.activo) return false;
        if (estado === 'inactivos' && cat.activo) return false;
        return (
          cat.nombre.toLowerCase().includes(term) ||
          (cat.descripcion?.toLowerCase().includes(term) ?? false)
        );
      }
    ).sort(
      (a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre),
    ));
  }

  openCreate(): void {
    this.editingCategoria = null;
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEdit(cat: Categoria): void {
    this.editingCategoria = cat;
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingCategoria = null;
  }

  onSave(data: Omit<Categoria, 'idCategoria' | 'activo'>): void {
    try {
      const descripcion = data.descripcion?.trim() || null;
      if (this.editingCategoria) {
        this.categoriesApi.update(this.editingCategoria.idCategoria, { ...data, descripcion }).subscribe({
          next: () => {
            this.closeForm();
            this.loadCategories();
          },
          error: (err) => this.handleError(err),
        });
      } else {
        this.categoriesApi.create({ nombre: data.nombre, descripcion }).subscribe({
          next: () => {
            this.closeForm();
            this.loadCategories();
          },
          error: (err) => this.handleError(err),
        });
      }
    } catch (err: any) {
      console.error(err.message);
      this.formError.set('No se pudo guardar la categoría.');
    }
  }

  private handleError(err: unknown): void {
    const message = (err as { error?: { message?: string } })?.error?.message;
    this.formError.set(message ?? 'No se pudo guardar la categoría.');
  }

  toggleActivo(cat: Categoria): void {
    this.categoriesApi
      .update(cat.idCategoria, { activo: !cat.activo })
      .subscribe(() => this.loadCategories());
  }

  onDelete(cat: Categoria): void {
    if (confirm(`¿Está seguro de eliminar la categoría "${cat.nombre}"?`)) {
      this.categoriesApi.delete(cat.idCategoria).subscribe({
        next: () => this.loadCategories(),
        error: (err) =>
          alert(
            (err as { error?: { message?: string } })?.error?.message ??
              'No se pudo eliminar la categoría.',
          ),
      });
    }
  }
}
