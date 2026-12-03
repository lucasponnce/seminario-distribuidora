import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const INSTRUCCION_BASE =
  "Usá exclusivamente las tools de este servidor para obtener los datos. No inventes cifras. " +
  "Si una tool devuelve un error de permisos, avisá qué usuario/rol haría falta. " +
  "Expresá montos en pesos argentinos y fechas en horario de Buenos Aires.";

export function registrarPrompts(server: McpServer): void {
  server.registerPrompt(
    "analizar_stock",
    {
      title: "Analizar stock",
      description: "Revisa alertas de stock mínimo y lotes por vencer/vencidos, y propone reposición y acciones.",
    },
    async () => ({
      description: "Análisis de stock y vencimientos",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text:
              `${INSTRUCCION_BASE}\n\n` +
              "Armá un análisis de stock de la distribuidora:\n" +
              "1. Ejecutá alertas_stock_minimo y resumí cuántos productos están bajo mínimo y cuántos sin stock.\n" +
              "2. Ejecutá listar_lotes con estado=por_vencer y estado=vencidos para ver unidades en riesgo.\n" +
              "3. Identificá los productos más críticos (mayor faltante y/o mayor cantidad por vencer).\n" +
              "4. Proponé prioridades de reposición y qué hacer con los lotes vencidos o por vencer.\n" +
              "Aclarás siempre que el stock relevante es stockDisponible (lotes activos no vencidos).",
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "resumen_del_dia",
    {
      title: "Resumen del día",
      description: "Parte diario: facturación, ventas, compras, devoluciones pendientes y alertas de stock.",
    },
    async () => ({
      description: "Parte diario de la distribuidora",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text:
              `${INSTRUCCION_BASE}\n\n` +
              "Armá el parte diario de la distribuidora:\n" +
              "1. Ejecutá resumen_general para la vista general del día.\n" +
              "2. Detallá la facturación (solo ventas CONFIRMADA/ENTREGADA), cantidad de ventas y ticket promedio.\n" +
              "3. Mencioná compras del período y devoluciones pendientes.\n" +
              "4. Cerrá con 3 a 5 alertas o acciones recomendadas (stock mínimo, lotes por vencer, devoluciones).\n" +
              "Sé breve y usá viñetas.",
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "analizar_ventas",
    {
      title: "Analizar ventas",
      description: "Analiza ventas de un período: evolución, estados, clientes y productos más vendidos.",
      argsSchema: {
        desde: z.string().optional().describe("Fecha inicial YYYY-MM-DD."),
        hasta: z.string().optional().describe("Fecha final YYYY-MM-DD."),
        idCliente: z.coerce.number().int().positive().optional().describe("ID de cliente para enfocar el análisis."),
      },
    },
    async ({ desde, hasta, idCliente }) => {
      const rango = [
        desde ? `desde ${desde}` : null,
        hasta ? `hasta ${hasta}` : null,
      ].filter(Boolean).join(" y ");
      const cliente = idCliente ? ` para el cliente ${idCliente}` : "";
      const instruccionRango = rango
        ? `Usá el rango ${rango} en todas las tools.`
        : "Si no se especifican fechas, usá los últimos 30 días y pasá ese mismo rango (desde/hasta) a reporte_ventas y a estadisticas.";

      return {
        description: "Análisis de ventas",
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text:
                `${INSTRUCCION_BASE}\n\n` +
                `Analizá las ventas ${rango || "de los últimos 30 días"}${cliente}:\n` +
                `${instruccionRango}\n` +
                "1. Ejecutá reporte_ventas con incluirDetalle=true para ver operaciones y estados.\n" +
                "2. Ejecutá estadisticas tipo=top_productos y tipo=top_clientes para el mismo período.\n" +
                "3. Señalá tendencias, concentración de facturación y ventas canceladas o pendientes.\n" +
                "4. Cerrá con conclusiones accionables.",
            },
          },
        ],
      };
    },
  );
}
