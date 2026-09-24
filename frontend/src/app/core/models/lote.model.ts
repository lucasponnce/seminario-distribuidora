import { Producto } from './producto.model';

export interface Lote {
  idLote: number;
  idProducto: number;
  numeroLote: string;
  cantidad: number;
  fechaVencimiento: string;
  activo: boolean;
  fechaAlta?: string;
  producto?: Producto;
}

export interface CreateLotePayload {
  idProducto: number;
  numeroLote: string;
  cantidad: number;
  fechaVencimiento: string;
  activo?: boolean;
}