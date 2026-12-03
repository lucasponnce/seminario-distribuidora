import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registrarPrompts } from "./prompts/operativas.js";
import { registrarRecursos } from "./resources/glosario.js";
import type { ToolContext } from "./tools/helpers.js";
import { registrarTools } from "./tools/index.js";

const INSTRUCCIONES = `Servidor MCP de solo lectura para la API de la distribuidora mayorista de bebidas.

Usá las tools para consultar datos reales. Nunca inventes cifras ni asumas registros que no devolvió una tool.
El servidor no modifica datos: todas las operaciones son consultas GET.

Reglas clave:
- stockDisponible = lotes activos no vencidos. stockActual = total, incluye vencidos. Para vender y alertar usá stockDisponible.
- Un lote que vence hoy ya está vencido (RN-07).
- Solo las ventas CONFIRMADA y ENTREGADA cuentan como facturación.
- Las bajas son lógicas (activo=false); usá incluirInactivos para verlas.
- Las fechas de los filtros son YYYY-MM-DD y se interpretan en horario de Buenos Aires.
- Si una tool devuelve un error de permisos, explicá qué rol se necesita.

Recursos disponibles:
- distribuidora://glosario: reglas de negocio y semántica de stock.
- distribuidora://esquema: entidades, relaciones y endpoints.

Para una vista rápida empezá con resumen_general. Para análisis de stock usá alertas_stock_minimo y listar_lotes.`;

export function crearServidor(ctx: ToolContext): McpServer {
  const server = new McpServer(
    {
      name: "distribuidora-mcp",
      version: "0.1.0",
    },
    { instructions: INSTRUCCIONES },
  );

  registrarTools(server, ctx);
  registrarRecursos(server);
  registrarPrompts(server);

  return server;
}
