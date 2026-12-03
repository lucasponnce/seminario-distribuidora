// Tipos de las respuestas de la API NestJS. Los Decimal de Prisma llegan
// serializados como string, por eso se aceptan ambos y se normalizan con
// `toNumber` antes de exponerlos a las tools.

export type DecimalLike = string | number;

export type Rol =
  | "ADMINISTRADOR"
  | "VENDEDOR"
  | "ENCARGADO_STOCK"
  | "ENCARGADO_DEVOLUCION";

export type EstadoVenta = "PENDIENTE" | "CONFIRMADA" | "ENTREGADA" | "CANCELADA";
export type EstadoCompra = "PENDIENTE" | "CONFIRMADA" | "RECIBIDA" | "CANCELADA";
export type EstadoDevolucion = "PENDIENTE" | "ACEPTADA" | "RECHAZADA";
export type TipoMovimientoStock = "VENTA" | "COMPRA" | "AJUSTE" | "DEVOLUCION";

export interface Categoria {
  idCategoria: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
}

export interface Producto {
  idProducto: number;
  idCategoria: number;
  codigoInterno: string;
  descripcion: string | null;
  unidadMedida: string | null;
  precioCosto: DecimalLike;
  precioVenta: DecimalLike;
  precioVentaMayorista: DecimalLike;
  stockActual: number;
  stockMinimo: number;
  stockMaximo: number | null;
  activo: boolean;
  fechaUltimaActualizacion: string;
  stockDisponible?: number;
  faltante?: number;
  sinStock?: boolean;
  categoria?: Categoria;
}

export interface ProductoResumen {
  idProducto: number;
  codigoInterno: string;
  descripcion: string | null;
}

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

export interface UsuarioResumen {
  idUsuario: number;
  nombre: string;
  apellido: string;
  username: string;
  rol: Rol;
}

export interface Usuario extends UsuarioResumen {
  email: string;
  telefono: string | null;
  activo: boolean;
  fechaAlta: string;
}

export interface Cliente {
  idCliente: number;
  razonSocial: string;
  cuit: string;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  localidad: string | null;
  provincia: string | null;
  condicionIva: string;
  activo: boolean;
  fechaAlta: string;
}

export interface Proveedor {
  idProveedor: number;
  razonSocial: string;
  cuit: string;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  condicionIva: string;
  activo: boolean;
  fechaAlta: string;
}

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
  precioUnitarioHistorico: DecimalLike;
  subtotalLinea: DecimalLike;
  producto?: Producto;
  detallesVentaLote?: DetalleVentaLote[];
}

export interface Venta {
  idVenta: number;
  idCliente: number;
  idUsuario: number;
  numeroComprobante: string;
  fechaHora: string;
  tipoComprobante: "FACTURA_A" | "FACTURA_B" | "REMITO";
  subtotal: DecimalLike;
  total: DecimalLike;
  estado: EstadoVenta;
  fechaAlta: string;
  cliente?: Cliente;
  usuario?: UsuarioResumen;
  detalles?: DetalleVenta[];
}

export interface DetalleCompra {
  idDetalleCompra: number;
  idCompra: number;
  idProducto: number;
  cantidad: number;
  precioCostoHistorico: DecimalLike;
  subtotalLinea: DecimalLike;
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
  tipoComprobante: "FACTURA_A" | "FACTURA_B" | "REMITO_PROVEEDOR";
  subtotal: DecimalLike;
  total: DecimalLike;
  estado: EstadoCompra;
  fechaAlta: string;
  proveedor?: Proveedor;
  usuario?: UsuarioResumen;
  detalles?: DetalleCompra[];
}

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
  idUsuarioRevision: number | null;
  fechaHora: string;
  fechaResolucion: string | null;
  motivo: string;
  estado: EstadoDevolucion;
  observaciones: string | null;
  fechaAlta: string;
  venta?: Venta;
  usuarioRegistra?: UsuarioResumen;
  usuarioRevisa?: UsuarioResumen | null;
  detalles?: DetalleDevolucion[];
}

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
  usuario?: UsuarioResumen;
  lote?: Lote | null;
}

export interface Paginado<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface HistorialPrecio {
  idHistorial: number;
  idProducto: number;
  idUsuario: number;
  fechaHora: string;
  precioCostoAnterior: DecimalLike | null;
  precioCostoNuevo: DecimalLike | null;
  precioVentaAnterior: DecimalLike | null;
  precioVentaNuevo: DecimalLike | null;
  precioMayoristaAnterior: DecimalLike | null;
  precioMayoristaNuevo: DecimalLike | null;
  producto?: ProductoResumen;
  usuario?: UsuarioResumen;
}

export interface AlertaStockMinimo {
  total: number;
  sinStock: number;
  items: Producto[];
}

export interface SerieDia {
  fecha: string;
  cantidad: number;
  total: number;
}

export interface ReporteOperaciones<T> {
  desde: string;
  hasta: string;
  totalOperaciones: number;
  totalMonto: number;
  serie: SerieDia[];
  items: T[];
}

export interface TopProducto {
  idProducto: number;
  codigoInterno: string | null;
  descripcion: string;
  unidadesVendidas: number;
  montoTotal: DecimalLike;
}

export interface Facturacion {
  totalGeneral: DecimalLike;
  cantidadVentas: number;
  detallePorDia: Array<{
    fecha: string;
    cantidadVentas: number;
    totalFacturado: DecimalLike;
  }>;
}

export interface TopCliente {
  posicion: number;
  idCliente: number;
  razonSocial: string;
  cuit: string | null;
  cantidadCompras: number;
  totalFacturado: DecimalLike;
}
