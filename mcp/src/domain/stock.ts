import { diasHasta, hoyBuenosAires } from "./format.js";
import type { Lote } from "./types.js";

export type EstadoLote = "inactivo" | "vacio" | "vencido" | "por_vencer" | "vigente";

export interface EstadoLoteCalculado {
  estado: EstadoLote;
  diasParaVencer: number;
  vencido: boolean;
}

export function calcularEstadoLote(
  lote: Pick<Lote, "activo" | "cantidad" | "fechaVencimiento">,
  diasPorVencer = 7,
  hoy: string = hoyBuenosAires(),
): EstadoLoteCalculado {
  const dias = diasHasta(lote.fechaVencimiento, hoy);

  if (!lote.activo) return { estado: "inactivo", diasParaVencer: dias, vencido: dias <= 0 };
  if (lote.cantidad <= 0) return { estado: "vacio", diasParaVencer: dias, vencido: dias <= 0 };
  if (dias <= 0) return { estado: "vencido", diasParaVencer: dias, vencido: true };
  if (dias <= diasPorVencer) return { estado: "por_vencer", diasParaVencer: dias, vencido: false };
  return { estado: "vigente", diasParaVencer: dias, vencido: false };
}

/** Un lote es vendible si está activo, tiene unidades y no venció (RN-07/RN-15). */
export function esLoteVigente(
  lote: Pick<Lote, "activo" | "cantidad" | "fechaVencimiento">,
  hoy: string = hoyBuenosAires(),
): boolean {
  return lote.activo && lote.cantidad > 0 && diasHasta(lote.fechaVencimiento, hoy) > 0;
}
