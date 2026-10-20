import { Cliente } from './cliente.model';
import { Lote } from './lote.model';
import { Producto } from './producto.model';
import { Usuario } from './usuario.model';

export const TIPOS_COMPROBANTE_VENTA = [
  'FACTURA_A',
  'FACTURA_B',
  'REMITO',
] as const;

export type TipoComprobanteVenta = (typeof TIPOS_COMPROBANTE_VENTA)[number];

export const ESTADOS_VENTA = ['PENDIENTE', 'CONFIRMADA', 'ENTREGADA', 'CANCELADA'] as const;

export type EstadoVenta = (typeof ESTADOS_VENTA)[number];

export interface DetalleVentaLote {
  idDetalleVentaLote: number;
  idDetalleVenta: number;
  idLote: number;
  cantidad: number;
  lote?: Lote;
}

export interface DetalleVenta {
  idDetalle: number;
  idVenta: number;
  idProducto: number;
  cantidad: number;
  precioUnitarioHistorico: number | string;
  subtotalLinea: number | string;
  producto?: Producto;
  detallesVentaLote?: DetalleVentaLote[];
}

export interface Venta {
  idVenta: number;
  idCliente: number;
  idUsuario: number;
  numeroComprobante: string;
  fechaHora: string;
  tipoComprobante: TipoComprobanteVenta;
  subtotal: number | string;
  total: number | string;
  estado: EstadoVenta;
  fechaAlta: string;
  cliente?: Cliente;
  usuario?: Pick<Usuario, 'idUsuario' | 'nombre' | 'apellido' | 'username' | 'rol'>;
  detalles?: DetalleVenta[];
}

export interface CreateDetalleVentaPayload {
  idProducto: number;
  cantidad: number;
  precioUnitario: number;
}

export interface CreateVentaPayload {
  idCliente: number;
  tipoComprobante: TipoComprobanteVenta;
  fechaHora?: string;
  detalles: CreateDetalleVentaPayload[];
}
