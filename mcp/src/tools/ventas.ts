import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { mapearVenta, mapearVentaResumen } from "../domain/mappers.js";
import {
  contarPor,
  ejecutar,
  ESTADOS_VENTA_FACTURABLES,
  ordenarDesc,
  paginarResultado,
  resolverRango,
  sumarMontos,
  type ToolContext,
} from "./helpers.js";

const EstadoVenta = z.enum(["PENDIENTE", "CONFIRMADA", "ENTREGADA", "CANCELADA"]);

export function registrarVentas(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "listar_ventas",
    {
      title: "Listar ventas",
      description:
        "Lista ventas en un rango de fechas (por defecto últimos 30 días) con cliente, vendedor, estado y totales. " +
        "Devuelve un resumen por venta; para el detalle de productos usá obtener_venta. " +
        "Solo CONFIRMADA y ENTREGADA cuentan como facturación.",
      inputSchema: {
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD (default: hace 30 días)."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD (default: hoy)."),
        estado: EstadoVenta.optional().describe("Estado de la venta."),
        idCliente: z.coerce.number().int().positive().optional().describe("ID del cliente."),
        idUsuario: z.coerce.number().int().positive().optional().describe("ID del usuario/vendedor."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de ventas."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ desde, hasta, estado, idCliente, idUsuario, limite, pagina }) =>
      ejecutar(ctx, "listar_ventas", async () => {
        const rango = resolverRango(desde, hasta, 30);
        const reporte = await ctx.api.reporteVentas(rango);

        const filtradas = reporte.items.filter((venta) => {
          if (estado !== undefined && venta.estado !== estado) return false;
          if (idCliente !== undefined && venta.idCliente !== idCliente) return false;
          if (idUsuario !== undefined && venta.idUsuario !== idUsuario) return false;
          return true;
        });

        const ordenadas = ordenarDesc(filtradas, (venta) => venta.fechaHora);
        const paginaResultado = paginarResultado(
          ordenadas.map(mapearVentaResumen),
          limite,
          pagina,
          ctx.maxRows,
        );

        return {
          rango,
          filtros: {
            estado: estado ?? null,
            idCliente: idCliente ?? null,
            idUsuario: idUsuario ?? null,
          },
          totalOperaciones: ordenadas.length,
          totalMonto: sumarMontos(ordenadas, (venta) => venta.total),
          totalFacturado: sumarMontos(
            ordenadas.filter((venta) => ESTADOS_VENTA_FACTURABLES.has(venta.estado)),
            (venta) => venta.total,
          ),
          porEstado: contarPor(ordenadas, (venta) => venta.estado),
          ...paginaResultado,
        };
      }),
  );

  server.registerTool(
    "obtener_venta",
    {
      title: "Obtener venta",
      description:
        "Devuelve el detalle completo de una venta: cliente, vendedor, estado, totales, líneas y lotes asignados a cada línea.",
      inputSchema: {
        idVenta: z.coerce.number().int().positive().describe("ID de la venta."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idVenta }) =>
      ejecutar(ctx, "obtener_venta", async () => {
        const venta = await ctx.api.venta(idVenta);
        return mapearVenta(venta);
      }),
  );
}
