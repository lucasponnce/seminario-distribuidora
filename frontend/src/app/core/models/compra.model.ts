import { Producto } from './producto.model';
import { Proveedor } from './proveedor.model';
import { Usuario } from './usuario.model';

export const TIPOS_COMPROBANTE_COMPRA = [
  'FACTURA_A',
  'FACTURA_B',
  'REMITO_PROVEEDOR',
] as const;

export type TipoComprobanteCompra = (typeof TIPOS_COMPROBANTE_COMPRA)[number];

export const ESTADOS_COMPRA = ['PENDIENTE', 'CONFIRMADA', 'RECIBIDA', 'CANCELADA'] as const;

export type EstadoCompra = (typeof ESTADOS_COMPRA)[number];

export interface DetalleCompra {
  idDetalleCompra: number;
  idCompra: number;
  idProducto: number;
  cantidad: number;
  precioCostoHistorico: number | string;
  subtotalLinea: number | string;
  numeroLote: string | null;
  fechaVencimiento: string | null;
  producto?: Producto;
}

export interface Compra {
  idCompra: number;
  idProveedor: number;
  idUsuario: number;
  numeroComprobante: string | null;
  fechaHora: string;
  tipoComprobante: TipoComprobanteCompra;
  subtotal: number | string;
  total: number | string;
  estado: EstadoCompra;
  fechaAlta: string;
  proveedor?: Proveedor;
  usuario?: Pick<Usuario, 'idUsuario' | 'nombre' | 'apellido' | 'username' | 'rol'>;
  detalles?: DetalleCompra[];
}

export interface CreateDetalleCompraPayload {
  idProducto: number;
  cantidad: number;
  precioCosto: number;
  numeroLote: string;
  fechaVencimiento: string;
}

export interface CreateCompraPayload {
  idProveedor: number;
  tipoComprobante: TipoComprobanteCompra;
  numeroComprobante?: string;
  fechaHora?: string;
  detalles: CreateDetalleCompraPayload[];
}