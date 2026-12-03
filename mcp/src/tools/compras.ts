import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { fechaBuenosAires } from "../domain/format.js";
import { mapearCompra, mapearCompraResumen } from "../domain/mappers.js";
import {
  contarPor,
  ejecutar,
  ordenarDesc,
  paginarResultado,
  sumarMontos,
  validarFecha,
  type ToolContext,
} from "./helpers.js";

const EstadoCompra = z.enum(["PENDIENTE", "CONFIRMADA", "RECIBIDA", "CANCELADA"]);

export function registrarCompras(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "listar_compras",
    {
      title: "Listar compras",
      description:
        "Lista compras a proveedores con proveedor, usuario, estado y totales. " +
        "Se puede filtrar por rango de fechas, estado, proveedor o usuario. " +
        "Devuelve un resumen por compra; para el detalle usá obtener_compra.",
      inputSchema: {
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD."),
        estado: EstadoCompra.optional().describe("Estado de la compra."),
        idProveedor: z.coerce.number().int().positive().optional().describe("ID del proveedor."),
        idUsuario: z.coerce.number().int().positive().optional().describe("ID del usuario que registró la compra."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de compras."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ desde, hasta, estado, idProveedor, idUsuario, limite, pagina }) =>
      ejecutar(ctx, "listar_compras", async () => {
        const desdeFinal = validarFecha(desde, "desde");
        const hastaFinal = validarFecha(hasta, "hasta");
        if (desdeFinal && hastaFinal && desdeFinal > hastaFinal) {
          throw new Error(`El rango es inválido: desde (${desdeFinal}) es posterior a hasta (${hastaFinal}).`);
        }

        const compras = await ctx.api.compras();
        const filtradas = compras.filter((compra) => {
          const fecha = fechaBuenosAires(compra.fechaHora);
          if (desdeFinal && fecha < desdeFinal) return false;
          if (hastaFinal && fecha > hastaFinal) return false;
          if (estado !== undefined && compra.estado !== estado) return false;
          if (idProveedor !== undefined && compra.idProveedor !== idProveedor) return false;
          if (idUsuario !== undefined && compra.idUsuario !== idUsuario) return false;
          return true;
        });

        const ordenadas = ordenarDesc(filtradas, (compra) => compra.fechaHora);
        const paginaResultado = paginarResultado(
          ordenadas.map(mapearCompraResumen),
          limite,
          pagina,
          ctx.maxRows,
        );

        return {
          rango: { desde: desdeFinal ?? null, hasta: hastaFinal ?? null },
          filtros: {
            estado: estado ?? null,
            idProveedor: idProveedor ?? null,
            idUsuario: idUsuario ?? null,
          },
          totalOperaciones: ordenadas.length,
          totalMonto: sumarMontos(ordenadas, (compra) => compra.total),
          porEstado: contarPor(ordenadas, (compra) => compra.estado),
          ...paginaResultado,
        };
      }),
  );

  server.registerTool(
    "obtener_compra",
    {
      title: "Obtener compra",
      description:
        "Devuelve el detalle completo de una compra: proveedor, usuario, estado, totales y líneas con lote y vencimiento.",
      inputSchema: {
        idCompra: z.coerce.number().int().positive().describe("ID de la compra."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idCompra }) =>
      ejecutar(ctx, "obtener_compra", async () => {
        const compra = await ctx.api.compra(idCompra);
        return mapearCompra(compra);
      }),
  );
}
