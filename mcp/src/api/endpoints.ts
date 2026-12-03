import type { ApiClient, QueryParams } from "./client.js";
import type {
  AlertaStockMinimo,
  Categoria,
  Cliente,
  Compra,
  Devolucion,
  Facturacion,
  HistorialPrecio,
  Lote,
  MovimientoStock,
  Paginado,
  Producto,
  Proveedor,
  ReporteOperaciones,
  TopCliente,
  TopProducto,
  Usuario,
  Venta,
} from "../domain/types.js";

export interface RangoFechas {
  desde?: string;
  hasta?: string;
}

export interface MovimientosParams extends RangoFechas {
  idProducto?: number;
  tipo?: string;
  page?: number;
  limit?: number;
}

export interface HistorialParams extends RangoFechas {
  idProducto?: number;
  page?: number;
  limit?: number;
}

export class DistribuidoraApi {
  constructor(private readonly client: ApiClient) {}

  // Catálogo
  products() {
    return this.client.get<Producto[]>("/products");
  }

  product(idProducto: number) {
    return this.client.get<Producto>(`/products/${idProducto}`);
  }

  categories() {
    return this.client.get<Categoria[]>("/categories");
  }

  // Stock
  alertasStockMinimo() {
    return this.client.get<AlertaStockMinimo>("/stock/alertas/stock-minimo");
  }

  movimientos(params: MovimientosParams = {}) {
    return this.client.get<Paginado<MovimientoStock>>(
      "/stock/movimientos",
      params as QueryParams,
    );
  }

  lotes() {
    return this.client.get<Lote[]>("/lotes");
  }

  lote(idLote: number) {
    return this.client.get<Lote>(`/lotes/${idLote}`);
  }

  // Comercial
  ventas() {
    return this.client.get<Venta[]>("/sales");
  }

  venta(idVenta: number) {
    return this.client.get<Venta>(`/sales/${idVenta}`);
  }

  compras() {
    return this.client.get<Compra[]>("/purchases");
  }

  compra(idCompra: number) {
    return this.client.get<Compra>(`/purchases/${idCompra}`);
  }

  devoluciones(params: { estado?: string; idVenta?: number } = {}) {
    return this.client.get<Devolucion[]>("/returns", params as QueryParams);
  }

  devolucion(idDevolucion: number) {
    return this.client.get<Devolucion>(`/returns/${idDevolucion}`);
  }

  // Maestros
  clientes() {
    return this.client.get<Cliente[]>("/clients");
  }

  cliente(idCliente: number) {
    return this.client.get<Cliente>(`/clients/${idCliente}`);
  }

  proveedores() {
    return this.client.get<Proveedor[]>("/providers");
  }

  proveedor(idProveedor: number) {
    return this.client.get<Proveedor>(`/providers/${idProveedor}`);
  }

  usuarios() {
    return this.client.get<Usuario[]>("/users");
  }

  // Reportes
  reporteVentas(params: RangoFechas = {}) {
    return this.client.get<ReporteOperaciones<Venta>>(
      "/reports/ventas",
      params as QueryParams,
    );
  }

  reporteCompras(params: RangoFechas = {}) {
    return this.client.get<ReporteOperaciones<Compra>>(
      "/reports/compras",
      params as QueryParams,
    );
  }

  reporteStockMinimo() {
    return this.client.get<Producto[]>("/reports/stock/minimo");
  }

  reporteStockSinStock() {
    return this.client.get<Producto[]>("/reports/stock/sin-stock");
  }

  reporteStockMovimientos(params: MovimientosParams = {}) {
    return this.client.get<Paginado<MovimientoStock>>(
      "/reports/stock/movimientos",
      params as QueryParams,
    );
  }

  // Estadísticas
  topProductos(params: RangoFechas & { limit?: number } = {}) {
    return this.client.get<TopProducto[]>(
      "/statistics/top-products",
      params as QueryParams,
    );
  }

  facturacion(params: RangoFechas = {}) {
    return this.client.get<Facturacion>("/statistics/billing", params as QueryParams);
  }

  topClientes(params: RangoFechas & { limit?: number } = {}) {
    return this.client.get<TopCliente[]>(
      "/statistics/top-clients",
      params as QueryParams,
    );
  }

  // Historial de precios
  historialPrecios(params: HistorialParams = {}) {
    return this.client.get<Paginado<HistorialPrecio>>(
      "/historial-precios",
      params as QueryParams,
    );
  }
}
