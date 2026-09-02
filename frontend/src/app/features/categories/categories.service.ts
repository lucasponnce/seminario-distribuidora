import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, tap } from 'rxjs';

import { Categoria } from '../../core/models/categoria.model';

@Injectable({
  providedIn: 'root',
})
export class CategoriesService {
  private readonly initialData: Categoria[] = [
    { idCategoria: 1, nombre: 'CERVEZAS', descripcion: 'Cervezas artesanales e industriales', activo: true },
    { idCategoria: 2, nombre: 'VINOS', descripcion: 'Vinos tintos, blancos y rosados', activo: true },
    { idCategoria: 3, nombre: 'ESPUMANTES', descripcion: 'Espumantes y champagne', activo: true },
    { idCategoria: 4, nombre: 'GASEOSAS', descripcion: 'Aguas saborizadas y gaseosas', activo: true },
    { idCategoria: 5, nombre: 'AGUAS', descripcion: 'Aguas minerales y saborizadas', activo: true },
    { idCategoria: 6, nombre: 'JUGOS', descripcion: 'Jugos y néctares', activo: true },
    { idCategoria: 7, nombre: 'DESTILADOS', descripcion: 'Whisky, vodka, gin, ron', activo: true },
    { idCategoria: 8, nombre: 'LICORES', descripcion: 'Licores y crema', activo: true },
  ];

  private readonly categories$ = new BehaviorSubject<Categoria[]>(this.initialData);

  getAll(): Observable<Categoria[]> {
    return this.categories$.asObservable();
  }

  getById(id: number): Observable<Categoria | undefined> {
    const cat = this.categories$.value.find((c) => c.idCategoria === id);
    return of(cat);
  }

  create(data: Omit<Categoria, 'idCategoria'>): Observable<Categoria> {
    const exists = this.categories$.value.some(
      (c) => c.nombre.toUpperCase() === data.nombre.toUpperCase()
    );
    if (exists) {
      throw new Error('Ya existe una categoría con ese nombre.');
    }
    const nextId = Math.max(...this.categories$.value.map((c) => c.idCategoria)) + 1;
    const newCat: Categoria = { ...data, idCategoria: nextId };
    return of(newCat).pipe(
      tap((cat) => this.categories$.next([...this.categories$.value, cat]))
    );
  }

  update(id: number, data: Partial<Omit<Categoria, 'idCategoria'>>): Observable<Categoria> {
    const current = this.categories$.value;
    const existsWithSameName = current.some(
      (c) => c.idCategoria !== id && c.nombre.toUpperCase() === (data.nombre?.toUpperCase() ?? '')
    );
    if (existsWithSameName) {
      throw new Error('Ya existe otra categoría con ese nombre.');
    }
    const updated = current.map((c) =>
      c.idCategoria === id ? { ...c, ...data } : c
    );
    const cat = updated.find((c) => c.idCategoria === id)!;
    return of(cat).pipe(
      tap(() => this.categories$.next(updated))
    );
  }

  toggleActivo(id: number): Observable<Categoria> {
    const current = this.categories$.value;
    const updated = current.map((c) =>
      c.idCategoria === id ? { ...c, activo: !c.activo } : c
    );
    const cat = updated.find((c) => c.idCategoria === id)!;
    return of(cat).pipe(
      tap(() => this.categories$.next(updated))
    );
  }

  delete(id: number): Observable<void> {
    const updated = this.categories$.value.filter((c) => c.idCategoria !== id);
    return of(void 0).pipe(
      tap(() => this.categories$.next(updated))
    );
  }
}
