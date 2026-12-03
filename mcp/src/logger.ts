import type { LogLevel } from "./config.js";

const NIVELES: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

export interface Logger {
  debug(mensaje: string, extra?: unknown): void;
  info(mensaje: string, extra?: unknown): void;
  warn(mensaje: string, extra?: unknown): void;
  error(mensaje: string, extra?: unknown): void;
}

/**
 * Los logs van SIEMPRE a stderr. En el transporte stdio, stdout es el canal
 * del protocolo MCP: escribir ahí rompe la comunicación con el cliente.
 */
export function crearLogger(nivel: LogLevel = "info"): Logger {
  const minimo = NIVELES[nivel];

  function escribir(nivelMensaje: Exclude<LogLevel, "silent">, mensaje: string, extra?: unknown) {
    if (NIVELES[nivelMensaje] < minimo) return;

    const sufijo = extra === undefined ? "" : ` ${serializar(extra)}`;
    process.stderr.write(`[distribuidora-mcp] [${nivelMensaje}] ${mensaje}${sufijo}\n`);
  }

  return {
    debug: (mensaje, extra) => escribir("debug", mensaje, extra),
    info: (mensaje, extra) => escribir("info", mensaje, extra),
    warn: (mensaje, extra) => escribir("warn", mensaje, extra),
    error: (mensaje, extra) => escribir("error", mensaje, extra),
  };
}

function serializar(value: unknown): string {
  if (value instanceof Error) return value.message;
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
