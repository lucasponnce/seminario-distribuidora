import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ToolContext } from "./helpers.js";
import { registrarCatalogo } from "./catalogo.js";
import { registrarCompras } from "./compras.js";
import { registrarDevoluciones } from "./devoluciones.js";
import { registrarMaestros } from "./maestros.js";
import { registrarReportes } from "./reportes.js";
import { registrarResumen } from "./resumen.js";
import { registrarStock } from "./stock.js";
import { registrarVentas } from "./ventas.js";

export function registrarTools(server: McpServer, ctx: ToolContext): void {
  registrarResumen(server, ctx);
  registrarCatalogo(server, ctx);
  registrarStock(server, ctx);
  registrarVentas(server, ctx);
  registrarCompras(server, ctx);
  registrarDevoluciones(server, ctx);
  registrarMaestros(server, ctx);
  registrarReportes(server, ctx);
}
