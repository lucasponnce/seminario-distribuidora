import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { fechaBuenosAires, money, redondear } from "../domain/format.js";
import {
  mapearLote,
  mapearProducto,
} from "../domain/mappers.js";
import { calcularEstadoLote } from "../domain/stock.js";
import {
  contarPor,
  ejecutar,
  resolverRango,
  sumarMontos,
  type ToolContext,
} from "./helpers.js";

export function registrarResumen(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "resumen_general",
    {
      title: "Resumen general",
      description:
        "Vista rápida del estado de la distribuidora: catálogo y stock, facturación del período (solo ventas " +
        "CONFIRMADA/ENTREGADA), compras totales y del período, devoluciones pendientes, lotes por vencer y vencidos, " +
        "y principales alertas de stock mínimo. Por defecto usa los últimos 30 días para ventas, compras del período " +
        "y devoluciones del período; el total de compras es histórico.",
      inputSchema: {
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD (default: hace 30 días)."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD (default: hoy)."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ desde, hasta }) =>
      ejecutar(ctx, "resumen_general", async () => {
        const rango = resolverRango(desde, hasta, 30);

        const [productos, categorias, alertas, facturacion, compras, devoluciones, lotes] =
          await Promise.all([
            ctx.api.products(),
            ctx.api.categories(),
            ctx.api.alertasStockMinimo(),
            ctx.api.facturacion(rango),
            ctx.api.compras(),
            ctx.api.devoluciones(),
            ctx.api.lotes(),
          ]);

        const productosActivos = productos.filter((producto) => producto.activo);
        const disponibles = productosActivos.map((producto) => producto.stockDisponible ?? 0);
        const stockDisponibleTotal = disponibles.reduce((total, valor) => total + valor, 0);
        const stockActualTotal = productosActivos.reduce(
          (total, producto) => total + producto.stockActual,
          0,
        );
        const sinStock = productosActivos.filter((producto) => (producto.stockDisponible ?? 0) === 0).length;
        const bajoMinimo = productosActivos.filter((producto) => {
          const disponible = producto.stockDisponible ?? 0;
          return disponible > 0 && disponible <= producto.stockMinimo;
        }).length;
        const enMinimo = productosActivos.filter(
          (producto) => (producto.stockDisponible ?? 0) <= producto.stockMinimo,
        ).length;

        const serie = facturacion.detallePorDia.map((dia) => ({
          fecha: dia.fecha,
          cantidadVentas: dia.cantidadVentas,
          totalFacturado: money(dia.totalFacturado),
        }));
        const mejorDia = serie.reduce<(typeof serie)[number] | null>(
          (mejor, dia) => (mejor === null || dia.totalFacturado > mejor.totalFacturado ? dia : mejor),
          null,
        );
        const totalFacturado = money(facturacion.totalGeneral);

        const devolucionesEnRango = devoluciones.filter((devolucion) => {
          const fecha = fechaBuenosAires(devolucion.fechaHora);
          return fecha >= rango.desde && fecha <= rango.hasta;
        });

        const lotesActivos = lotes.filter((lote) => lote.activo);
        const lotesConEstado = lotesActivos.map((lote) => ({
          lote,
          calculado: calcularEstadoLote(lote),
        }));
        const resumenLotes = lotesConEstado.reduce(
          (resumen, { lote, calculado }) => {
            resumen[calculado.estado] += 1;
            if (calculado.estado === "vigente" || calculado.estado === "por_vencer") {
              resumen.unidadesDisponibles += lote.cantidad;
            }
            if (calculado.estado === "vencido") resumen.unidadesVencidas += lote.cantidad;
            return resumen;
          },
          {
            vigente: 0,
            por_vencer: 0,
            vencido: 0,
            vacio: 0,
            inactivo: 0,
            unidadesDisponibles: 0,
            unidadesVencidas: 0,
          },
        );
        resumenLotes.inactivo = lotes.length - lotesActivos.length;

        const lotesPorVencer = lotesConEstado
          .filter(({ calculado }) => calculado.estado === "por_vencer")
          .sort((a, b) => a.lote.fechaVencimiento.localeCompare(b.lote.fechaVencimiento))
          .slice(0, 5)
          .map(({ lote }) => mapearLote(lote));

        const lotesVencidos = lotesConEstado
          .filter(({ calculado }) => calculado.estado === "vencido")
          .sort((a, b) => a.lote.fechaVencimiento.localeCompare(b.lote.fechaVencimiento))
          .slice(0, 5)
          .map(({ lote }) => mapearLote(lote));

        const comprasEnRango = compras.filter((compra) => {
          const fecha = fechaBuenosAires(compra.fechaHora);
          return fecha >= rango.desde && fecha <= rango.hasta;
        });

        return {
          generadoEn: new Date().toISOString(),
          rango,
          catalogo: {
            categoriasActivas: categorias.filter((categoria) => categoria.activo).length,
            productosTotales: productos.length,
            productosActivos: productosActivos.length,
            productosInactivos: productos.length - productosActivos.length,
            productosSinStock: sinStock,
            productosBajoMinimo: bajoMinimo,
            productosEnMinimo: enMinimo,
            stockActualTotal,
            stockDisponibleTotal,
          },
          ventas: {
            totalFacturado,
            cantidadVentas: facturacion.cantidadVentas,
            ticketPromedio:
              facturacion.cantidadVentas > 0
                ? redondear(totalFacturado / facturacion.cantidadVentas)
                : 0,
            diasConVentas: serie.length,
            mejorDia,
            serie,
          },
          compras: {
            totalOperaciones: compras.length,
            totalMonto: sumarMontos(compras, (compra) => compra.total),
            porEstado: contarPor(compras, (compra) => compra.estado),
            enRango: {
              totalOperaciones: comprasEnRango.length,
              totalMonto: sumarMontos(comprasEnRango, (compra) => compra.total),
              porEstado: contarPor(comprasEnRango, (compra) => compra.estado),
            },
          },
          devoluciones: {
            enRango: devolucionesEnRango.length,
            porEstadoEnRango: contarPor(devolucionesEnRango, (devolucion) => devolucion.estado),
            pendientesTotales: devoluciones.filter((devolucion) => devolucion.estado === "PENDIENTE").length,
            totalVentaAsociadaEnRango: sumarMontos(
              devolucionesEnRango,
              (devolucion) => devolucion.venta?.total,
            ),
          },
          lotes: {
            total: lotes.length,
            activos: lotesActivos.length,
            ...resumenLotes,
          },
          alertasStock: {
            total: alertas.total,
            sinStock: alertas.sinStock,
            principales: alertas.items.slice(0, 5).map(mapearProducto),
          },
          lotesPorVencer,
          lotesVencidos,
        };
      }),
  );
}
