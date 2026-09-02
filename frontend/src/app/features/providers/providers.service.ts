import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, tap } from 'rxjs';

import { Proveedor } from '../../core/models/proveedor.model';

@Injectable({
  providedIn: 'root',
})
export class ProvidersService {
  private readonly initialData: Proveedor[] = [
    {
      idProveedor: 1,
      razonSocial: 'CERVECERIA PATAGONIA SA',
      cuit: '30711222333',
      email: 'ventas@patagonia.com',
      telefono: '1155566777',
      direccion: 'Ruta 40 km 2200',
      condicionIva: 'RESPONSABLE_INSCRIPTO',
      activo: true,
    },
    {
      idProveedor: 2,
      razonSocial: 'BODEGAS DEL SUR SRL',
      cuit: '30444555666',
      email: 'contacto@bodegasdelsur.com',
      telefono: '2614445566',
      direccion: 'Calle San Martín 1200',
      condicionIva: 'RESPONSABLE_INSCRIPTO',
      activo: true,
    },
    {
      idProveedor: 3,
      razonSocial: 'DISTRIBUIDORA VITIVINICOLA',
      cuit: '20333444555',
      email: null,
      telefono: '3517778899',
      direccion: 'Av. Sabattini 980',
      condicionIva: 'MONOTRIBUTISTA',
      activo: true,
    },
    {
      idProveedor: 4,
      razonSocial: 'COOPERATIVA DE BEBIDAS',
      cuit: '30666777888',
      email: 'ventas@coobebidas.org',
      telefono: '2214445566',
      direccion: 'Calle 7 540',
      condicionIva: 'EXENTO',
      activo: false,
    },
  ];

  private readonly providers$ = new BehaviorSubject<Proveedor[]>(this.initialData);

  getAll(): Observable<Proveedor[]> {
    return this.providers$.asObservable();
  }

  getById(id: number): Observable<Proveedor | undefined> {
    const proveedor = this.providers$.value.find((p) => p.idProveedor === id);
    return of(proveedor);
  }

  create(data: Omit<Proveedor, 'idProveedor'>): Observable<Proveedor> {
    const exists = this.providers$.value.some(
      (p) => p.cuit.toUpperCase() === data.cuit.toUpperCase()
    );
    if (exists) {
      throw new Error('Ya existe un proveedor con ese CUIT.');
    }
    const nextId = Math.max(...this.providers$.value.map((p) => p.idProveedor)) + 1;
    const newProveedor: Proveedor = { ...data, idProveedor: nextId };
    return of(newProveedor).pipe(
      tap((prov) => this.providers$.next([...this.providers$.value, prov]))
    );
  }

  update(id: number, data: Partial<Omit<Proveedor, 'idProveedor'>>): Observable<Proveedor> {
    const current = this.providers$.value;
    const existsWithSameCuit = current.some(
      (p) =>
        p.idProveedor !== id &&
        p.cuit.toUpperCase() === (data.cuit?.toUpperCase() ?? '')
    );
    if (existsWithSameCuit) {
      throw new Error('Ya existe otro proveedor con ese CUIT.');
    }
    const updated = current.map((p) =>
      p.idProveedor === id ? { ...p, ...data } : p
    );
    const proveedor = updated.find((p) => p.idProveedor === id)!;
    return of(proveedor).pipe(
      tap(() => this.providers$.next(updated))
    );
  }

  toggleActivo(id: number): Observable<Proveedor> {
    const current = this.providers$.value;
    const updated = current.map((p) =>
      p.idProveedor === id ? { ...p, activo: !p.activo } : p
    );
    const proveedor = updated.find((p) => p.idProveedor === id)!;
    return of(proveedor).pipe(
      tap(() => this.providers$.next(updated))
    );
  }

  delete(id: number): Observable<void> {
    const updated = this.providers$.value.filter((p) => p.idProveedor !== id);
    return of(void 0).pipe(
      tap(() => this.providers$.next(updated))
    );
  }
}
