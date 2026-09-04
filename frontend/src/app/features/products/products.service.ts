import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, tap } from 'rxjs';

import { Producto } from '../../core/models/producto.model';

@Injectable({
  providedIn: 'root',
})
export class ProductsService {
  private readonly initialData: Producto[] = [
    { idProducto: 1, idCategoria: 1, codigoInterno: 'CERV-001', codigoBarras: '7790001001001', descripcion: 'Quilmes Clásica 473ml', unidadMedida: 'Mililitro', precioCosto: 180, precioVenta: 250, precioVentaMayorista: 220, stockActual: 120, stockMinimo: 20, stockMaximo: 200, activo: true },
    { idProducto: 2, idCategoria: 1, codigoInterno: 'CERV-002', codigoBarras: '7790001001002', descripcion: 'Corona Extra 330ml', unidadMedida: 'Mililitro', precioCosto: 220, precioVenta: 350, precioVentaMayorista: 300, stockActual: 80, stockMinimo: 15, stockMaximo: 150, activo: true },
    { idProducto: 3, idCategoria: 1, codigoInterno: 'CERV-003', codigoBarras: '7790001001003', descripcion: 'Patagonia Amber Lager 473ml', unidadMedida: 'Mililitro', precioCosto: 250, precioVenta: 380, precioVentaMayorista: 330, stockActual: 60, stockMinimo: 10, stockMaximo: 100, activo: true },
    { idProducto: 4, idCategoria: 2, codigoInterno: 'VINO-001', codigoBarras: '7790002002001', descripcion: 'Norton Malbec 750ml', unidadMedida: 'Mililitro', precioCosto: 350, precioVenta: 520, precioVentaMayorista: 450, stockActual: 45, stockMinimo: 10, stockMaximo: 80, activo: true },
    { idProducto: 5, idCategoria: 2, codigoInterno: 'VINO-002', codigoBarras: '7790002002002', descripcion: 'Santa Julia Chenin Dulce 750ml', unidadMedida: 'Mililitro', precioCosto: 280, precioVenta: 420, precioVentaMayorista: 370, stockActual: 35, stockMinimo: 10, stockMaximo: 60, activo: true },
    { idProducto: 6, idCategoria: 3, codigoInterno: 'ESP-001', codigoBarras: '7790003003001', descripcion: 'Corton Brut Rosé 750ml', unidadMedida: 'Mililitro', precioCosto: 400, precioVenta: 600, precioVentaMayorista: 520, stockActual: 25, stockMinimo: 8, stockMaximo: 50, activo: true },
    { idProducto: 7, idCategoria: 4, codigoInterno: 'GAS-001', codigoBarras: '7790004004001', descripcion: 'Coca-Cola 500ml', unidadMedida: 'Mililitro', precioCosto: 120, precioVenta: 200, precioVentaMayorista: 170, stockActual: 200, stockMinimo: 50, stockMaximo: 400, activo: true },
    { idProducto: 8, idCategoria: 4, codigoInterno: 'GAS-002', codigoBarras: '7790004004002', descripcion: 'Sprite 500ml', unidadMedida: 'Mililitro', precioCosto: 120, precioVenta: 200, precioVentaMayorista: 170, stockActual: 150, stockMinimo: 50, stockMaximo: 300, activo: true },
    { idProducto: 9, idCategoria: 5, codigoInterno: 'AGU-001', codigoBarras: '7790005005001', descripcion: 'Eco de los Andes 600ml', unidadMedida: 'Mililitro', precioCosto: 80, precioVenta: 140, precioVentaMayorista: 120, stockActual: 180, stockMinimo: 40, stockMaximo: 350, activo: true },
    { idProducto: 10, idCategoria: 6, codigoInterno: 'JUG-001', codigoBarras: '7790006006001', descripcion: 'Cfrutas Naranja 1L', unidadMedida: 'Litro', precioCosto: 150, precioVenta: 230, precioVentaMayorista: 200, stockActual: 90, stockMinimo: 20, stockMaximo: 160, activo: true },
    { idProducto: 11, idCategoria: 7, codigoInterno: 'DEST-001', codigoBarras: '7790007007001', descripcion: 'Johnnie Walker Red 700ml', unidadMedida: 'Mililitro', precioCosto: 2800, precioVenta: 4200, precioVentaMayorista: 3700, stockActual: 15, stockMinimo: 5, stockMaximo: 30, activo: true },
    { idProducto: 12, idCategoria: 8, codigoInterno: 'LIC-001', codigoBarras: '7790008008001', descripcion: 'Fernet Branca 700ml', unidadMedida: 'Mililitro', precioCosto: 1200, precioVenta: 1800, precioVentaMayorista: 1550, stockActual: 30, stockMinimo: 8, stockMaximo: 50, activo: true },
  ];

  private readonly products$ = new BehaviorSubject<Producto[]>(this.initialData);

  getAll(): Observable<Producto[]> {
    return this.products$.asObservable();
  }

  getById(id: number): Observable<Producto | undefined> {
    const prod = this.products$.value.find((p) => p.idProducto === id);
    return of(prod);
  }

  create(data: Omit<Producto, 'idProducto'>): Observable<Producto> {
    const exists = this.products$.value.some(
      (p) => p.codigoInterno.toUpperCase() === data.codigoInterno.toUpperCase()
    );
    if (exists) {
      throw new Error('Ya existe un producto con ese código interno.');
    }
    const nextId = Math.max(...this.products$.value.map((p) => p.idProducto)) + 1;
    const newProd: Producto = { ...data, idProducto: nextId };
    return of(newProd).pipe(
      tap((prod) => this.products$.next([...this.products$.value, prod]))
    );
  }

  update(id: number, data: Partial<Omit<Producto, 'idProducto'>>): Observable<Producto> {
    const current = this.products$.value;
    const existsWithSameCode = current.some(
      (p) => p.idProducto !== id && p.codigoInterno.toUpperCase() === (data.codigoInterno?.toUpperCase() ?? '')
    );
    if (existsWithSameCode) {
      throw new Error('Ya existe otro producto con ese código interno.');
    }
    const updated = current.map((p) =>
      p.idProducto === id ? { ...p, ...data } : p
    );
    const prod = updated.find((p) => p.idProducto === id)!;
    return of(prod).pipe(
      tap(() => this.products$.next(updated))
    );
  }

  toggleActivo(id: number): Observable<Producto> {
    const current = this.products$.value;
    const updated = current.map((p) =>
      p.idProducto === id ? { ...p, activo: !p.activo } : p
    );
    const prod = updated.find((p) => p.idProducto === id)!;
    return of(prod).pipe(
      tap(() => this.products$.next(updated))
    );
  }

  delete(id: number): Observable<void> {
    const updated = this.products$.value.filter((p) => p.idProducto !== id);
    return of(void 0).pipe(
      tap(() => this.products$.next(updated))
    );
  }
}
