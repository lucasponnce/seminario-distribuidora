import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { fechaBuenosAires } from "../domain/format.js";
import { mapearDevolucion, mapearDevolucionResumen } from "../domain/mappers.js";
import {
  contarPor,
  ejecutar,
  ordenarDesc,
  paginarResultado,
  sumarMontos,
  validarFecha,
  type ToolContext,
} from "./helpers.js";

const EstadoDevolucion = z.enum(["PENDIENTE", "ACEPTADA", "RECHAZADA"]);

export function registrarDevoluciones(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "listar_devoluciones",
    {
      title: "Listar devoluciones",
      description:
        "Lista devoluciones con la venta asociada, cliente, motivo, estado y quién la registró/revisó. " +
        "Se puede filtrar por estado, venta y rango de fechas.",
      inputSchema: {
        estado: EstadoDevolucion.optional().describe("Estado de la devolución."),
        idVenta: z.coerce.number().int().positive().optional().describe("ID de la venta asociada."),
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de devoluciones."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ estado, idVenta, desde, hasta, limite, pagina }) =>
      ejecutar(ctx, "listar_devoluciones", async () => {
        const desdeFinal = validarFecha(desde, "desde");
        const hastaFinal = validarFecha(hasta, "hasta");
        if (desdeFinal && hastaFinal && desdeFinal > hastaFinal) {
          throw new Error(`El rango es inválido: desde (${desdeFinal}) es posterior a hasta (${hastaFinal}).`);
        }

        const devoluciones = await ctx.api.devoluciones({ estado, idVenta });
        const filtradas = devoluciones.filter((devolucion) => {
          const fecha = fechaBuenosAires(devolucion.fechaHora);
          if (desdeFinal && fecha < desdeFinal) return false;
          if (hastaFinal && fecha > hastaFinal) return false;
          return true;
        });

        const ordenadas = ordenarDesc(filtradas, (devolucion) => devolucion.fechaHora);
        const paginaResultado = paginarResultado(
          ordenadas.map(mapearDevolucionResumen),
          limite,
          pagina,
          ctx.maxRows,
        );

        return {
          rango: { desde: desdeFinal ?? null, hasta: hastaFinal ?? null },
          filtros: { estado: estado ?? null, idVenta: idVenta ?? null },
          totalUnidades: ordenadas.reduce(
            (total, devolucion) =>
              total +
              (devolucion.detalles?.reduce((subtotal, detalle) => subtotal + detalle.cantidad, 0) ?? 0),
            0,
          ),
          totalVentaAsociada: sumarMontos(ordenadas, (devolucion) => devolucion.venta?.total),
          porEstado: contarPor(ordenadas, (devolucion) => devolucion.estado),
          ...paginaResultado,
        };
      }),
  );

  server.registerTool(
    "obtener_devolucion",
    {
      title: "Obtener devolución",
      description:
        "Devuelve el detalle completo de una devolución: venta y cliente asociados, motivo, observaciones, estado, " +
        "usuarios que registraron/revisaron y productos involucrados.",
      inputSchema: {
        idDevolucion: z.coerce.number().int().positive().describe("ID de la devolución."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idDevolucion }) =>
      ejecutar(ctx, "obtener_devolucion", async () => {
        const devolucion = await ctx.api.devolucion(idDevolucion);
        return mapearDevolucion(devolucion);
      }),
  );
}
