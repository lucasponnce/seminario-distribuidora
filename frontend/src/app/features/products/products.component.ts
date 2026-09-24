import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';

import { Producto } from '../../core/models/producto.model';
import { Categoria } from '../../core/models/categoria.model';
import { ProductsApiService } from '../../core/services/products/products.api.service';
import { CategoriesApiService } from '../../core/services/categories/categories.api.service';
import { ProductFormComponent } from './product-form.component';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [FormsModule, NgClass, ProductFormComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <h2 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">Productos</h2>
          <p class="mt-1 text-sm text-[#4c4546]">Gestione el catálogo de productos de la distribuidora.</p>
        </div>
        <button
          (click)="openCreate()"
          class="inline-flex items-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#303030]"
        >
          <span class="material-symbols-outlined text-sm">add</span>
          Nuevo producto
        </button>
      </div>

      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <div class="relative w-full max-w-sm">
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7e7576]">search</span>
            <input
              [(ngModel)]="searchTerm"
              (input)="filterProducts()"
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] py-2.5 pl-10 pr-4 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              placeholder="Buscar productos..."
              type="text"
            />
          </div>
          <select
            [(ngModel)]="estadoFilter"
            (change)="filterProducts()"
            class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
          >
            <option value="todos">Todos</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
          </select>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-sm">
            <thead>
              <tr class="bg-[#f3f3f3] text-[#4c4546]">
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Código</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Descripción</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Categoría</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">P. Venta</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock</th>
                <th class="px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Estado</th>
                <th class="w-32 px-3 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Acciones</th>
              </tr>
            </thead>
            <tbody class="text-[#1b1b1b]">
              @for (prod of filteredProducts(); track prod.idProducto) {
                <tr
                  class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]"
                  [ngClass]="!prod.activo ? 'bg-[#f6f5f5] text-[#8b8586]' : ''"
                >
                  <td class="whitespace-nowrap px-3 py-4 font-mono text-xs font-semibold">{{ prod.codigoInterno }}</td>
                  <td class="px-3 py-4">{{ prod.descripcion }}</td>
                  <td class="px-3 py-4">
                    <span class="rounded-full bg-[#f3f3f3] px-2 py-0.5 text-xs font-medium text-[#4c4546]">
                      {{ getCategoryName(prod.idCategoria) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap px-3 py-4 text-right font-semibold">{{ formatCurrency(prod.precioVenta) }}</td>
                  <td class="px-3 py-4 text-right">
                    <span
                      class="font-semibold"
                      [ngClass]="prod.stockActual <= prod.stockMinimo ? 'text-[#ba1a1a]' : 'text-[#1b1b1b]'"
                    >
                      {{ prod.stockActual }}
                    </span>
                  </td>
                  <td class="px-3 py-4">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      [ngClass]="prod.activo ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-[#fff3e0] text-[#ef6c00]'"
                    >
                      <span
                        class="h-1.5 w-1.5 rounded-full"
                        [ngClass]="prod.activo ? 'bg-[#2e7d32]' : 'bg-[#ef6c00]'"
                      ></span>
                      {{ prod.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="px-3 py-4">
                    <div class="flex items-center gap-1">
                      @if (prod.activo) {
                        <button
                          (click)="openEdit(prod)"
                          class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                          aria-label="Editar"
                        >
                          <span class="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                      }
                      <button
                        (click)="toggleActivo(prod)"
                        class="rounded p-1 transition hover:bg-[#f3f3f3]"
                        [ngClass]="prod.activo ? 'text-[#ef6c00]' : 'text-[#2e7d32]'"
                        [attr.aria-label]="prod.activo ? 'Desactivar' : 'Activar'"
                      >
                        <span class="material-symbols-outlined text-[18px]">
                          {{ prod.activo ? 'toggle_on' : 'toggle_off' }}
                        </span>
                      </button>
                      @if (prod.activo) {
                        <button
                          (click)="onDelete(prod)"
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
                  <td colspan="7" class="px-3 py-8 text-center text-sm text-[#4c4546]">
                    No se encontraron productos.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showForm()) {
        <app-product-form
          [producto]="editingProducto"
          [serverError]="formError()"
          (save)="onSave($event)"
          (cancel)="closeForm()"
        ></app-product-form>
      }
    </section>
  `,
})
export class ProductsComponent implements OnInit {
  private readonly productsApi = inject(ProductsApiService);
  private readonly categoriesApi = inject(CategoriesApiService);

  readonly allProducts = signal<Producto[]>([]);
  readonly filteredProducts = signal<Producto[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  searchTerm = '';
  estadoFilter = 'todos';
  showForm = signal(false);
  editingProducto: Producto | null = null;
  formError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.categoriesApi.getAll().subscribe((cats) => {
      this.categorias.set(cats);
    });
    this.productsApi.getAll().subscribe((prods) => {
      this.allProducts.set(prods);
      this.filterProducts();
    });
  }

  filterProducts(): void {
    const term = this.searchTerm.toLowerCase();
    const estado = this.estadoFilter;
    this.filteredProducts.set(this.allProducts().filter(
      (p) => {
        if (estado === 'activos' && !p.activo) return false;
        if (estado === 'inactivos' && p.activo) return false;
        return (
          p.codigoInterno.toLowerCase().includes(term) ||
          p.descripcion?.toLowerCase().includes(term) ||
          this.getCategoryName(p.idCategoria).toLowerCase().includes(term)
        );
      }
    ).sort((a, b) => Number(b.activo) - Number(a.activo)));
  }

  getCategoryName(idCategoria: number): string {
    return this.categorias().find((c) => c.idCategoria === idCategoria)?.nombre ?? 'Sin categoría';
  }

  formatCurrency(value: number): string {
    return `$${value.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;
  }

  openCreate(): void {
    this.editingProducto = null;
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEdit(prod: Producto): void {
    this.editingProducto = prod;
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingProducto = null;
  }

  onSave(data: Omit<Producto, 'idProducto'>): void {
    try {
      const { stockActual: _stockActual, ...rest } = data;
      if (this.editingProducto) {
        this.productsApi.update(this.editingProducto.idProducto, { ...rest, activo: data.activo }).subscribe({
          next: () => {
            this.closeForm();
            this.loadProducts();
          },
          error: (err) => this.handleError(err),
        });
      } else {
        const { activo: _activo, ...createPayload } = rest;
        this.productsApi.create(createPayload).subscribe({
          next: () => {
            this.closeForm();
            this.loadProducts();
          },
          error: (err) => this.handleError(err),
        });
      }
    } catch (err: any) {
      console.error(err.message);
      this.formError.set('No se pudo guardar el producto.');
    }
  }

  private handleError(err: unknown): void {
    const message = (err as { error?: { message?: string } })?.error?.message;
    this.formError.set(message ?? 'No se pudo guardar el producto.');
  }

  toggleActivo(prod: Producto): void {
    this.productsApi
      .update(prod.idProducto, { activo: !prod.activo })
      .subscribe(() => this.loadProducts());
  }

  onDelete(prod: Producto): void {
    if (confirm(`¿Está seguro de eliminar el producto "${prod.descripcion ?? ''}"?`)) {
      this.productsApi.delete(prod.idProducto).subscribe({
        next: () => this.loadProducts(),
        error: (err) =>
          alert(
            (err as { error?: { message?: string } })?.error?.message ??
              'No se pudo eliminar el producto.',
          ),
      });
    }
  }
}
