import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { money, redondear } from "../domain/format.js";
import {
  mapearCompraResumen,
  mapearMovimiento,
  mapearProducto,
  mapearVentaResumen,
} from "../domain/mappers.js";
import { normalizarLimite, normalizarPagina } from "../domain/paginate.js";
import {
  contarPor,
  ejecutar,
  ESTADOS_VENTA_FACTURABLES,
  paginarResultado,
  resolverRango,
  sumarMontos,
  validarFecha,
  type ToolContext,
} from "./helpers.js";

const TipoReporteStock = z.enum(["minimo", "sin_stock", "movimientos"]);
const TipoMovimiento = z.enum(["VENTA", "COMPRA", "AJUSTE", "DEVOLUCION"]);
const TipoEstadistica = z.enum(["top_productos", "facturacion", "top_clientes"]);

export function registrarReportes(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "reporte_ventas",
    {
      title: "Reporte de ventas",
      description:
        "Reporte de ventas por período (default últimos 30 días): total de operaciones, monto total, monto facturado " +
        "(solo CONFIRMADA/ENTREGADA), desglose por estado y serie diaria. " +
        "Por defecto no incluye el detalle de cada venta; usá incluirDetalle=true para verlo.",
      inputSchema: {
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD."),
        incluirDetalle: z.boolean().optional().default(false).describe("Incluir el resumen de cada venta."),
        limite: z.coerce.number().int().positive().optional().describe("Máximo de ventas en el detalle."),
        pagina: z.coerce.number().int().positive().optional().describe("Página del detalle, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ desde, hasta, incluirDetalle, limite, pagina }) =>
      ejecutar(ctx, "reporte_ventas", async () => {
        const rango = resolverRango(desde, hasta, 30);
        const reporte = await ctx.api.reporteVentas(rango);

        return {
          rango,
          totalOperaciones: reporte.totalOperaciones,
          totalMonto: redondear(reporte.totalMonto),
          totalFacturado: sumarMontos(
            reporte.items.filter((venta) => ESTADOS_VENTA_FACTURABLES.has(venta.estado)),
            (venta) => venta.total,
          ),
          porEstado: contarPor(reporte.items, (venta) => venta.estado),
          serie: reporte.serie.map((dia) => ({ ...dia, total: redondear(dia.total) })),
          ...(incluirDetalle
            ? {
                detalle: paginarResultado(
                  reporte.items.map(mapearVentaResumen),
                  limite,
                  pagina,
                  ctx.maxRows,
                ),
              }
            : {}),
        };
      }),
  );

  server.registerTool(
    "reporte_compras",
    {
      title: "Reporte de compras",
      description:
        "Reporte de compras por período (default últimos 30 días): total de operaciones, monto, desglose por estado " +
        "y serie diaria. Por defecto no incluye el detalle de cada compra.",
      inputSchema: {
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD."),
        incluirDetalle: z.boolean().optional().default(false).describe("Incluir el resumen de cada compra."),
        limite: z.coerce.number().int().positive().optional().describe("Máximo de compras en el detalle."),
        pagina: z.coerce.number().int().positive().optional().describe("Página del detalle, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ desde, hasta, incluirDetalle, limite, pagina }) =>
      ejecutar(ctx, "reporte_compras", async () => {
        const rango = resolverRango(desde, hasta, 30);
        const reporte = await ctx.api.reporteCompras(rango);

        return {
          rango,
          totalOperaciones: reporte.totalOperaciones,
          totalMonto: redondear(reporte.totalMonto),
          porEstado: contarPor(reporte.items, (compra) => compra.estado),
          serie: reporte.serie.map((dia) => ({ ...dia, total: redondear(dia.total) })),
          ...(incluirDetalle
            ? {
                detalle: paginarResultado(
                  reporte.items.map(mapearCompraResumen),
                  limite,
                  pagina,
                  ctx.maxRows,
                ),
              }
            : {}),
        };
      }),
  );

  server.registerTool(
    "reporte_stock",
    {
      title: "Reporte de stock",
      description:
        "Reportes de stock: productos en mínimo (minimo), productos sin stock (sin_stock) o movimientos de stock " +
        "(movimientos). Todos usan stockDisponible (lotes activos no vencidos) salvo movimientos.",
      inputSchema: {
        tipo: TipoReporteStock.describe("Tipo de reporte."),
        idProducto: z.coerce.number().int().positive().optional().describe("Filtrar por producto (mínimo, sin stock y movimientos)."),
        tipoMovimiento: TipoMovimiento.optional().describe("Filtrar movimientos por tipo."),
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD (solo movimientos)."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD (solo movimientos)."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de resultados."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ tipo, idProducto, tipoMovimiento, desde, hasta, pagina, limite }) =>
      ejecutar(ctx, "reporte_stock", async () => {
        if (tipo === "movimientos") {
          const limit = normalizarLimite(limite, Math.min(ctx.maxRows, 100));
          const page = normalizarPagina(pagina);
          const resultado = await ctx.api.reporteStockMovimientos({
            idProducto,
            tipo: tipoMovimiento,
            desde,
            hasta,
            page,
            limit,
          });
          return {
            tipo,
            total: resultado.total,
            pagina: resultado.page,
            limite: resultado.limit,
            mostrados: resultado.items.length,
            items: resultado.items.map(mapearMovimiento),
          };
        }

        const productos =
          tipo === "minimo"
            ? await ctx.api.reporteStockMinimo()
            : await ctx.api.reporteStockSinStock();

        const filtrados = productos
          .filter((producto) => idProducto === undefined || producto.idProducto === idProducto)
          .sort((a, b) => a.codigoInterno.localeCompare(b.codigoInterno));

        return {
          tipo,
          filtros: { idProducto: idProducto ?? null },
          ...paginarResultado(filtrados.map(mapearProducto), limite, pagina, ctx.maxRows),
        };
      }),
  );

  server.registerTool(
    "estadisticas",
    {
      title: "Estadísticas",
      description:
        "Estadísticas de facturación y ventas. tipo=top_productos: productos más vendidos; tipo=facturacion: total " +
        "facturado y detalle por día; tipo=top_clientes: ranking de clientes. " +
        "Solo cuenta ventas CONFIRMADA/ENTREGADA. Sin fechas, considera todo el histórico.",
      inputSchema: {
        tipo: TipoEstadistica.describe("Tipo de estadística."),
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad de filas para los rankings (default 5)."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ tipo, desde, hasta, limite }) =>
      ejecutar(ctx, "estadisticas", async () => {
        const desdeFinal = validarFecha(desde, "desde");
        const hastaFinal = validarFecha(hasta, "hasta");
        if (desdeFinal && hastaFinal && desdeFinal > hastaFinal) {
          throw new Error(`El rango es inválido: desde (${desdeFinal}) es posterior a hasta (${hastaFinal}).`);
        }

        const rango = { desde: desdeFinal, hasta: hastaFinal };

        if (tipo === "facturacion") {
          const facturacion = await ctx.api.facturacion(rango);
          return {
            tipo,
            rango,
            totalGeneral: money(facturacion.totalGeneral),
            cantidadVentas: facturacion.cantidadVentas,
            ticketPromedio:
              facturacion.cantidadVentas > 0
                ? redondear(money(facturacion.totalGeneral) / facturacion.cantidadVentas)
                : 0,
            detallePorDia: facturacion.detallePorDia.map((dia) => ({
              ...dia,
              totalFacturado: money(dia.totalFacturado),
            })),
          };
        }

        const limit = normalizarLimite(limite, Math.min(ctx.maxRows, 100), 5);

        if (tipo === "top_productos") {
          const productos = await ctx.api.topProductos({ ...rango, limit });
          return {
            tipo,
            rango,
            limite: limit,
            items: productos.map((producto) => ({
              ...producto,
              montoTotal: money(producto.montoTotal),
            })),
          };
        }

        const clientes = await ctx.api.topClientes({ ...rango, limit });
        return {
          tipo,
          rango,
          limite: limit,
          items: clientes.map((cliente) => ({
            ...cliente,
            totalFacturado: money(cliente.totalFacturado),
          })),
        };
      }),
  );
}
