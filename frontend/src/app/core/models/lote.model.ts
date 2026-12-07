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
  fechaVencimiento: string;
  activo?: boolean;
}

// CU-35: al editar un lote solo se envían número y vencimiento.
export interface UpdateLotePayload {
  numeroLote?: string;
  fechaVencimiento?: string;
  activo?: boolean;
}

export interface LoteFormPayload {
  idProducto?: number;
  numeroLote: string;
  fechaVencimiento: string;
}