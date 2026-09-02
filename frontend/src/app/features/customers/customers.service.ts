import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, tap } from 'rxjs';

import { Cliente } from '../../core/models/cliente.model';

@Injectable({
  providedIn: 'root',
})
export class CustomersService {
  private readonly initialData: Cliente[] = [
    {
      idCliente: 1,
      razonSocial: 'BAR EL CENTRO SRL',
      cuit: '20123456789',
      email: 'info@elcentrobar.com',
      telefono: '1141234567',
      direccion: 'Av. Corrientes 1120',
      localidad: 'CABA',
      provincia: 'Buenos Aires',
      condicionIva: 'RESPONSABLE_INSCRIPTO',
      activo: true,
    },
    {
      idCliente: 2,
      razonSocial: 'DISTRIBUIDORA NORTE SA',
      cuit: '30987654321',
      email: 'ventas@distnorte.com',
      telefono: '3414567890',
      direccion: 'Bv. Oroño 842',
      localidad: 'Rosario',
      provincia: 'Santa Fe',
      condicionIva: 'RESPONSABLE_INSCRIPTO',
      activo: true,
    },
    {
      idCliente: 3,
      razonSocial: 'KIOSCO LUNA',
      cuit: '20222333444',
      email: null,
      telefono: '3515556677',
      direccion: 'Av. Colón 350',
      localidad: 'Córdoba',
      provincia: 'Córdoba',
      condicionIva: 'MONOTRIBUTISTA',
      activo: true,
    },
    {
      idCliente: 4,
      razonSocial: 'CLUB DEPORTIVO SUR',
      cuit: '30555666777',
      email: 'events@clubsur.org',
      telefono: '2914445566',
      direccion: 'Ruta 22 km 650',
      localidad: 'Bahía Blanca',
      provincia: 'Buenos Aires',
      condicionIva: 'EXENTO',
      activo: false,
    },
  ];

  private readonly customers$ = new BehaviorSubject<Cliente[]>(this.initialData);

  getAll(): Observable<Cliente[]> {
    return this.customers$.asObservable();
  }

  getById(id: number): Observable<Cliente | undefined> {
    const cliente = this.customers$.value.find((c) => c.idCliente === id);
    return of(cliente);
  }

  create(data: Omit<Cliente, 'idCliente'>): Observable<Cliente> {
    const exists = this.customers$.value.some(
      (c) => c.cuit.toUpperCase() === data.cuit.toUpperCase()
    );
    if (exists) {
      throw new Error('Ya existe un cliente con ese CUIT.');
    }
    const nextId = Math.max(...this.customers$.value.map((c) => c.idCliente)) + 1;
    const newCliente: Cliente = { ...data, idCliente: nextId };
    return of(newCliente).pipe(
      tap((cliente) => this.customers$.next([...this.customers$.value, cliente]))
    );
  }

  update(id: number, data: Partial<Omit<Cliente, 'idCliente'>>): Observable<Cliente> {
    const current = this.customers$.value;
    const existsWithSameCuit = current.some(
      (c) =>
        c.idCliente !== id &&
        c.cuit.toUpperCase() === (data.cuit?.toUpperCase() ?? '')
    );
    if (existsWithSameCuit) {
      throw new Error('Ya existe otro cliente con ese CUIT.');
    }
    const updated = current.map((c) =>
      c.idCliente === id ? { ...c, ...data } : c
    );
    const cliente = updated.find((c) => c.idCliente === id)!;
    return of(cliente).pipe(
      tap(() => this.customers$.next(updated))
    );
  }

  toggleActivo(id: number): Observable<Cliente> {
    const current = this.customers$.value;
    const updated = current.map((c) =>
      c.idCliente === id ? { ...c, activo: !c.activo } : c
    );
    const cliente = updated.find((c) => c.idCliente === id)!;
    return of(cliente).pipe(
      tap(() => this.customers$.next(updated))
    );
  }

  delete(id: number): Observable<void> {
    const updated = this.customers$.value.filter((c) => c.idCliente !== id);
    return of(void 0).pipe(
      tap(() => this.customers$.next(updated))
    );
  }
}
