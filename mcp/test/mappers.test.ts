import { describe, expect, it } from "vitest";
import { mapearLote, mapearProducto, mapearVentaResumen } from "../src/domain/mappers.ts";
import type { Lote, Producto, Venta } from "../src/domain/types.ts";

describe("mappers", () => {
  it("mapea producto y convierte Decimal a número", () => {
    const producto = {
      idProducto: 1,
      idCategoria: 1,
      codigoInterno: "PROD-001",
      descripcion: "Cerveza",
      unidadMedida: "BOTELLA",
      precioCosto: "1450",
      precioVenta: "2150",
      precioVentaMayorista: "1892",
      stockActual: 100,
      stockMinimo: 10,
      stockMaximo: 200,
      activo: true,
      fechaUltimaActualizacion: "2026-12-02T00:00:00.000Z",
      stockDisponible: 4,
      categoria: { idCategoria: 1, nombre: "Cerveza", descripcion: null, activo: true },
    } as Producto;

    expect(mapearProducto(producto)).toMatchObject({
      precioCosto: 1450,
      precioVenta: 2150,
      stockDisponible: 4,
      faltante: 6,
      bajoMinimo: true,
      sinStock: false,
      categoria: "Cerveza",
    });
  });

  it("marca como vencido un lote que vence hoy", () => {
    const lote = {
      idLote: 1,
      idProducto: 1,
      numeroLote: "LOT-1",
      cantidad: 10,
      fechaVencimiento: "2026-12-03T00:00:00.000Z",
      activo: true,
    } as Lote;

    expect(mapearLote(lote, 7, "2026-12-03")).toMatchObject({
      fechaVencimiento: "2026-12-03",
      diasParaVencer: 0,
      estado: "vencido",
      vencido: true,
    });
  });

  it("el resumen de venta no incluye el detalle pero sí las unidades", () => {
    const venta = {
      idVenta: 1,
      idCliente: 1,
      idUsuario: 1,
      numeroComprobante: "FCA-1",
      fechaHora: "2026-12-03T12:00:00.000Z",
      tipoComprobante: "FACTURA_A",
      subtotal: "100",
      total: "121",
      estado: "CONFIRMADA",
      fechaAlta: "2026-12-03T12:00:00.000Z",
      cliente: { idCliente: 1, razonSocial: "Cliente", cuit: "20111111112" },
      usuario: {
        idUsuario: 1,
        nombre: "Ana",
        apellido: "Pérez",
        username: "aperez",
        rol: "VENDEDOR",
      },
      detalles: [
        {
          idDetalle: 1,
          idVenta: 1,
          idProducto: 1,
          cantidad: 2,
          precioUnitarioHistorico: "50",
          subtotalLinea: "100",
        },
      ],
    } as Venta;

    const resumen = mapearVentaResumen(venta);
    expect(resumen).toMatchObject({
      idVenta: 1,
      total: 121,
      cantidadUnidades: 2,
      estado: "CONFIRMADA",
    });
    expect("detalles" in resumen).toBe(false);
  });
});
