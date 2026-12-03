import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { coincideTexto } from "../domain/format.js";
import {
  mapearAlertaStock,
  mapearLote,
  mapearMovimiento,
} from "../domain/mappers.js";
import { calcularEstadoLote, type EstadoLote } from "../domain/stock.js";
import { normalizarLimite, normalizarPagina } from "../domain/paginate.js";
import { ejecutar, paginarResultado, type ToolContext } from "./helpers.js";

const EstadoLoteFiltro = z.enum([
  "todos",
  "vigentes",
  "por_vencer",
  "vencidos",
  "vacios",
  "inactivos",
]);

const TipoMovimiento = z.enum(["VENTA", "COMPRA", "AJUSTE", "DEVOLUCION"]);

export function registrarStock(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "alertas_stock_minimo",
    {
      title: "Alertas de stock mínimo",
      description:
        "Lista los productos activos cuyo stock disponible está en el mínimo o por debajo. " +
        "Usa stockDisponible (lotes activos no vencidos), no stockActual.",
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () =>
      ejecutar(ctx, "alertas_stock_minimo", async () => {
        const alerta = await ctx.api.alertasStockMinimo();
        return mapearAlertaStock(alerta);
      }),
  );

  server.registerTool(
    "listar_lotes",
    {
      title: "Listar lotes",
      description:
        "Lista lotes con su producto, cantidad, vencimiento y estado calculado. " +
        "RN-07: un lote que vence hoy ya cuenta como vencido. " +
        "Por defecto muestra solo lotes vigentes (activos, con cantidad y no vencidos). " +
        "Usá estado=por_vencer para la ventana de días (7 por defecto) o estado=vencidos para los ya vencidos.",
      inputSchema: {
        idProducto: z.coerce.number().int().positive().optional().describe("ID del producto."),
        texto: z
          .string()
          .trim()
          .min(1)
          .optional()
          .describe("Texto a buscar en número de lote, código o descripción del producto."),
        estado: EstadoLoteFiltro.optional().default("vigentes").describe(
          "vigentes: activos, con cantidad y no vencidos; por_vencer: vencen dentro de los próximos días; " +
            "vencidos: vencimiento hoy o anterior; vacios: cantidad 0; inactivos: dados de baja lógica; todos: sin filtrar por estado.",
        ),
        dias: z.coerce
          .number()
          .int()
          .positive()
          .max(365)
          .optional()
          .default(7)
          .describe("Ventana en días para estado=por_vencer (default 7)."),
        incluirInactivos: z.boolean().optional().default(false).describe("Incluir lotes inactivos (salvo estado=inactivos)."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de resultados."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idProducto, texto, estado, dias, incluirInactivos, limite, pagina }) =>
      ejecutar(ctx, "listar_lotes", async () => {
        const lotes = await ctx.api.lotes();

        const base = lotes.filter((lote) => {
          if (idProducto !== undefined && lote.idProducto !== idProducto) return false;
          if (estado !== "inactivos" && !incluirInactivos && !lote.activo) return false;
          if (estado === "inactivos" && lote.activo) return false;
          return coincideTexto(
            [lote.numeroLote, lote.producto?.codigoInterno, lote.producto?.descripcion],
            texto,
          );
        });

        const conEstado = base.map((lote) => ({
          lote,
          calculado: calcularEstadoLote(lote, dias),
        }));

        const resumen = conEstado.reduce<Record<EstadoLote, number>>(
          (acc, { calculado }) => {
            acc[calculado.estado] += 1;
            return acc;
          },
          { vigente: 0, por_vencer: 0, vencido: 0, vacio: 0, inactivo: 0 },
        );

        const filtrados = conEstado
          .filter(({ calculado }) => {
            if (estado === "todos") return true;
            if (estado === "vigentes") return calculado.estado === "vigente";
            if (estado === "por_vencer") return calculado.estado === "por_vencer";
            if (estado === "vencidos") return calculado.estado === "vencido";
            if (estado === "vacios") return calculado.estado === "vacio";
            return calculado.estado === "inactivo";
          })
          .sort((a, b) => a.lote.fechaVencimiento.localeCompare(b.lote.fechaVencimiento));

        const paginaResultado = paginarResultado(
          filtrados.map(({ lote }) => mapearLote(lote, dias)),
          limite,
          pagina,
          ctx.maxRows,
        );

        return {
          filtros: {
            idProducto: idProducto ?? null,
            texto: texto ?? null,
            estado,
            dias,
            incluirInactivos,
          },
          resumen,
          ...paginaResultado,
        };
      }),
  );

  server.registerTool(
    "movimientos_stock",
    {
      title: "Movimientos de stock",
      description:
        "Historial paginado de movimientos de stock (venta, compra, ajuste o devolución) con producto, lote, usuario, " +
        "cantidad y stock anterior/nuevo.",
      inputSchema: {
        idProducto: z.coerce.number().int().positive().optional().describe("ID del producto."),
        tipo: TipoMovimiento.optional().describe("Tipo de movimiento."),
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de movimientos (máx. 100)."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idProducto, tipo, desde, hasta, pagina, limite }) =>
      ejecutar(ctx, "movimientos_stock", async () => {
        const limit = normalizarLimite(limite, Math.min(ctx.maxRows, 100));
        const page = normalizarPagina(pagina);
        const resultado = await ctx.api.movimientos({
          idProducto,
          tipo,
          desde,
          hasta,
          page,
          limit,
        });

        return {
          total: resultado.total,
          pagina: resultado.page,
          limite: resultado.limit,
          mostrados: resultado.items.length,
          items: resultado.items.map(mapearMovimiento),
        };
      }),
  );
}
