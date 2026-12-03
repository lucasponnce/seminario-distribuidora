import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { coincideTexto } from "../domain/format.js";
import { calcularEstadoLote } from "../domain/stock.js";
import {
  mapearCategoria,
  mapearHistorial,
  mapearLote,
  mapearProducto,
} from "../domain/mappers.js";
import { normalizarLimite, normalizarPagina } from "../domain/paginate.js";
import { ejecutar, paginarResultado, type ToolContext } from "./helpers.js";

const EstadoStock = z.enum(["todos", "con_stock", "bajo_minimo", "sin_stock"]);

export function registrarCatalogo(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "buscar_productos",
    {
      title: "Buscar productos",
      description:
        "Busca productos del catálogo por texto libre (código, descripción o categoría), categoría o estado de stock. " +
        "Usa stockDisponible (lotes activos no vencidos), no stockActual. Devuelve precios y stock.",
      inputSchema: {
        texto: z
          .string()
          .trim()
          .min(1)
          .optional()
          .describe("Texto a buscar en código interno, descripción o categoría (sin distinguir mayúsculas ni acentos)."),
        idCategoria: z.coerce.number().int().positive().optional().describe("ID de categoría para filtrar."),
        estadoStock: EstadoStock.optional().default("todos").describe(
          "con_stock: disponible > 0; bajo_minimo: 0 < disponible <= mínimo; sin_stock: disponible = 0.",
        ),
        incluirInactivos: z.boolean().optional().default(false).describe("Incluir productos dados de baja lógica."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de resultados (máx. MCP_MAX_ROWS)."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ texto, idCategoria, estadoStock, incluirInactivos, limite, pagina }) =>
      ejecutar(ctx, "buscar_productos", async () => {
        const productos = await ctx.api.products();

        const filtrados = productos.filter((producto) => {
          if (!incluirInactivos && !producto.activo) return false;
          if (idCategoria !== undefined && producto.idCategoria !== idCategoria) return false;
          if (
            !coincideTexto(
              [producto.codigoInterno, producto.descripcion, producto.categoria?.nombre],
              texto,
            )
          ) {
            return false;
          }

          const disponible = producto.stockDisponible ?? 0;
          if (estadoStock === "con_stock" && disponible <= 0) return false;
          if (
            estadoStock === "bajo_minimo" &&
            !(disponible > 0 && disponible <= producto.stockMinimo)
          ) {
            return false;
          }
          if (estadoStock === "sin_stock" && disponible !== 0) return false;

          return true;
        });

        filtrados.sort((a, b) => a.codigoInterno.localeCompare(b.codigoInterno));
        const paginaResultado = paginarResultado(
          filtrados.map(mapearProducto),
          limite,
          pagina,
          ctx.maxRows,
        );

        return {
          filtros: { texto: texto ?? null, idCategoria: idCategoria ?? null, estadoStock, incluirInactivos },
          ...paginaResultado,
        };
      }),
  );

  server.registerTool(
    "obtener_producto",
    {
      title: "Obtener producto",
      description:
        "Devuelve el detalle de un producto, sus precios, stock total y disponible, y el estado de todos sus lotes " +
        "(vigente, por vencer, vencido, vacío o inactivo).",
      inputSchema: {
        idProducto: z.coerce.number().int().positive().describe("ID del producto."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idProducto }) =>
      ejecutar(ctx, "obtener_producto", async () => {
        const [producto, lotes] = await Promise.all([
          ctx.api.product(idProducto),
          ctx.api.lotes(),
        ]);

        const lotesProducto = lotes.filter((lote) => lote.idProducto === idProducto);
        const resumenLotes = lotesProducto.reduce(
          (resumen, lote) => {
            const estado = calcularEstadoLote(lote).estado;
            resumen[estado] = (resumen[estado] ?? 0) + 1;
            if (estado === "vigente" || estado === "por_vencer") {
              resumen.unidadesDisponibles += lote.cantidad;
            }
            return resumen;
          },
          {
            vigente: 0,
            por_vencer: 0,
            vencido: 0,
            vacio: 0,
            inactivo: 0,
            unidadesDisponibles: 0,
          },
        );

        lotesProducto.sort((a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento));

        return {
          producto: mapearProducto(producto),
          resumenLotes,
          lotes: lotesProducto.map((lote) => mapearLote(lote)),
        };
      }),
  );

  server.registerTool(
    "listar_categorias",
    {
      title: "Listar categorías",
      description:
        "Lista las categorías con la cantidad de productos activos y el stock disponible total de cada una.",
      inputSchema: {
        incluirInactivas: z.boolean().optional().default(false).describe("Incluir categorías dadas de baja lógica."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ incluirInactivas }) =>
      ejecutar(ctx, "listar_categorias", async () => {
        const [categorias, productos] = await Promise.all([
          ctx.api.categories(),
          ctx.api.products(),
        ]);

        const items = categorias
          .filter((categoria) => incluirInactivas || categoria.activo)
          .map((categoria) => {
            const productosCategoria = productos.filter(
              (producto) => producto.idCategoria === categoria.idCategoria,
            );
            const activos = productosCategoria.filter((producto) => producto.activo);
            return {
              ...mapearCategoria(categoria),
              productosTotales: productosCategoria.length,
              productosActivos: activos.length,
              stockDisponibleTotal: activos.reduce(
                (total, producto) => total + (producto.stockDisponible ?? 0),
                0,
              ),
            };
          })
          .sort((a, b) => a.nombre.localeCompare(b.nombre));

        return { total: items.length, items };
      }),
  );

  server.registerTool(
    "historial_precios",
    {
      title: "Historial de precios",
      description:
        "Consulta los cambios de precio registrados (costo, venta y mayorista) con producto, usuario y fecha. " +
        "Se puede filtrar por producto y por rango de fechas.",
      inputSchema: {
        idProducto: z.coerce.number().int().positive().optional().describe("ID del producto."),
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de registros (máx. 100)."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idProducto, desde, hasta, pagina, limite }) =>
      ejecutar(ctx, "historial_precios", async () => {
        const limit = normalizarLimite(limite, Math.min(ctx.maxRows, 100));
        const page = normalizarPagina(pagina);
        const resultado = await ctx.api.historialPrecios({
          idProducto,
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
          items: resultado.items.map(mapearHistorial),
        };
      }),
  );
}
