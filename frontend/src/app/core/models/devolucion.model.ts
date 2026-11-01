import { Producto } from './producto.model';
import { Usuario } from './usuario.model';
import { Venta } from './venta.model';

export const ESTADOS_DEVOLUCION = ['PENDIENTE', 'ACEPTADA', 'RECHAZADA'] as const;

export type EstadoDevolucion = (typeof ESTADOS_DEVOLUCION)[number];

export const ESTADOS_REVISION_DEVOLUCION = ['ACEPTADA', 'RECHAZADA'] as const;

export type EstadoRevisionDevolucion = (typeof ESTADOS_REVISION_DEVOLUCION)[number];

export interface DetalleDevolucion {
  idDetalleDevolucion: number;
  idDevolucion: number;
  idProducto: number;
  cantidad: number;
  producto?: Producto;
}

export interface Devolucion {
  idDevolucion: number;
  idVenta: number;
  idUsuario: number;
  idUsuarioRevision?: number | null;
  fechaHora: string;
  fechaResolucion?: string | null;
  motivo: string;
  estado: EstadoDevolucion;
  observaciones?: string | null;
  fechaAlta: string;
  venta?: Venta;
  usuarioRegistra?: Pick<Usuario, 'idUsuario' | 'nombre' | 'apellido' | 'username' | 'rol'>;
  usuarioRevisa?: Pick<Usuario, 'idUsuario' | 'nombre' | 'apellido' | 'username' | 'rol'> | null;
  detalles?: DetalleDevolucion[];
}

export interface CreateDevolucionDetallePayload {
  idProducto: number;
  cantidad: number;
}

export interface CreateDevolucionPayload {
  idVenta: number;
  motivo: string;
  detalles: CreateDevolucionDetallePayload[];
}

export interface UpdateDevolucionPayload {
  motivo?: string;
  detalles?: CreateDevolucionDetallePayload[];
}

export interface ReviewDevolucionPayload {
  estado: EstadoRevisionDevolucion;
  observaciones?: string;
}

export interface FindDevolucionesFiltros {
  estado?: EstadoDevolucion;
  idVenta?: number;
}
