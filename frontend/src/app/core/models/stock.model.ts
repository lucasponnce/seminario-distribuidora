import { Lote } from './lote.model';
import { Producto } from './producto.model';
import { Usuario } from './usuario.model';

export const TIPOS_MOVIMIENTO_STOCK = [
  'VENTA',
  'COMPRA',
  'AJUSTE',
  'DEVOLUCION',
] as const;

export type TipoMovimientoStock = (typeof TIPOS_MOVIMIENTO_STOCK)[number];

export interface MovimientoStock {
  idMovimiento: number;
  idProducto: number;
  idUsuario: number;
  idLote: number | null;
  fechaHora: string;
  tipoOperacion: TipoMovimientoStock;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  motivo: string | null;
  referenciaId: number | null;
  producto?: Producto;
  usuario?: Pick<Usuario, 'idUsuario' | 'nombre' | 'apellido' | 'username' | 'rol'>;
  lote?: Lote | null;
}

export interface MovimientosPage {
  items: MovimientoStock[];
  total: number;
  page: number;
  limit: number;
}

export interface FindMovimientosParams {
  idProducto?: number;
  tipo?: TipoMovimientoStock;
  desde?: string;
  hasta?: string;
  page?: number;
  limit?: number;
}

export interface CreateAjusteStockPayload {
  idProducto: number;
  idLote: number;
  cantidad: number;
  motivo: string;
}


export interface AlertaStockMinimo extends Producto {
  faltante: number;
  sinStock: boolean;
}

export interface AlertasStockMinimoResponse {
  total: number;
  sinStock: number;
  items: AlertaStockMinimo[];
}
