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
  /** Positivo si ingresa stock, negativo si sale */
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  motivo: string | null;
  /** Id de la Venta / Compra / Devolución que originó el movimiento; null en AJUSTE */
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
  /** Delta firmado: positivo ingresa stock, negativo lo egresa (RN-11) */
  cantidad: number;
  /** Obligatorio (RN-05) */
  motivo: string;
}


/** RF-26 / CU-38: producto activo con stock actual <= stock mínimo */
export interface AlertaStockMinimo extends Producto {
  /** stockMinimo - stockActual */
  faltante: number;
  sinStock: boolean;
}

export interface AlertasStockMinimoResponse {
  total: number;
  sinStock: number;
  items: AlertaStockMinimo[];
}
