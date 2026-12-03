import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { DistribuidoraApi } from "../api/endpoints.js";
import { ApiError } from "../api/client.js";
import { hoyBuenosAires, redondear, sumarDias } from "../domain/format.js";
import { paginar, type Pagina } from "../domain/paginate.js";
import type { Logger } from "../logger.js";

export interface ToolContext {
  api: DistribuidoraApi;
  maxRows: number;
  logger: Logger;
}

export type ToolResult = CallToolResult;

export function ok(data: unknown): ToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

export function errorResult(error: unknown): ToolResult {
  const mensaje =
    error instanceof ApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : "Ocurrió un error inesperado.";

  return {
    isError: true,
    content: [{ type: "text", text: `Error: ${mensaje}` }],
  };
}

export async function ejecutar(
  ctx: ToolContext,
  nombre: string,
  fn: () => Promise<unknown>,
): Promise<ToolResult> {
  try {
    return ok(await fn());
  } catch (error) {
    ctx.logger.error(`Falló la tool ${nombre}`, error);
    return errorResult(error);
  }
}

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validarFecha(valor: string | undefined, campo: string): string | undefined {
  if (valor === undefined) return undefined;
  if (!FECHA_RE.test(valor) || Number.isNaN(Date.parse(`${valor}T00:00:00Z`))) {
    throw new Error(`${campo} debe tener formato YYYY-MM-DD (por ejemplo 2026-12-03).`);
  }
  return valor;
}

export interface Rango {
  desde: string;
  hasta: string;
}

/**
 * Completa un rango de fechas. Si no se pasan fechas, usa los últimos N días
 * (incluyendo hoy). Si solo se pasa una punta, completa la otra.
 */
export function resolverRango(
  desde: string | undefined,
  hasta: string | undefined,
  diasDefecto: number,
): Rango {
  const hoy = hoyBuenosAires();
  const desdeFinal = validarFecha(desde, "desde");
  const hastaFinal = validarFecha(hasta, "hasta");

  let rango: Rango;
  if (desdeFinal && hastaFinal) {
    rango = { desde: desdeFinal, hasta: hastaFinal };
  } else if (desdeFinal) {
    rango = { desde: desdeFinal, hasta: hoy };
  } else if (hastaFinal) {
    rango = { desde: sumarDias(hastaFinal, -diasDefecto), hasta: hastaFinal };
  } else {
    rango = { desde: sumarDias(hoy, -diasDefecto), hasta: hoy };
  }

  if (rango.desde > rango.hasta) {
    throw new Error(`El rango es inválido: desde (${rango.desde}) es posterior a hasta (${rango.hasta}).`);
  }

  return rango;
}

export function paginarResultado<T>(
  items: T[],
  limite: number | undefined,
  pagina: number | undefined,
  maxRows: number,
  defectoLimite = 20,
): Pagina<T> {
  return paginar(items, limite, pagina, maxRows, defectoLimite);
}

export function ordenarDesc<T>(items: T[], clave: (item: T) => string): T[] {
  return [...items].sort((a, b) => clave(b).localeCompare(clave(a)));
}

export function sumarMontos<T>(items: T[], valor: (item: T) => unknown): number {
  return redondear(
    items.reduce((total, item) => total + Number(valor(item) ?? 0), 0),
  );
}

export function contarPor<T>(items: T[], clave: (item: T) => string): Record<string, number> {
  return items.reduce<Record<string, number>>((acumulado, item) => {
    const key = clave(item);
    acumulado[key] = (acumulado[key] ?? 0) + 1;
    return acumulado;
  }, {});
}

export const ESTADOS_VENTA_FACTURABLES = new Set(["CONFIRMADA", "ENTREGADA"]);
