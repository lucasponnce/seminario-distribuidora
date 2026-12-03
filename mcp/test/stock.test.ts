import { describe, expect, it } from "vitest";
import { calcularEstadoLote, esLoteVigente } from "../src/domain/stock.ts";

const HOY = "2026-12-03";

function lote(cantidad: number, fechaVencimiento: string, activo = true) {
  return { cantidad, fechaVencimiento, activo };
}

describe("stock", () => {
  it("clasifica los lotes según RN-07", () => {
    expect(calcularEstadoLote(lote(10, "2026-12-04"), 7, HOY)).toMatchObject({
      estado: "por_vencer",
      diasParaVencer: 1,
      vencido: false,
    });
    expect(calcularEstadoLote(lote(10, "2026-12-10"), 7, HOY)).toMatchObject({
      estado: "por_vencer",
      diasParaVencer: 7,
    });
    expect(calcularEstadoLote(lote(10, "2026-12-11"), 7, HOY)).toMatchObject({
      estado: "vigente",
      diasParaVencer: 8,
    });
    expect(calcularEstadoLote(lote(10, "2026-12-03"), 7, HOY)).toMatchObject({
      estado: "vencido",
      diasParaVencer: 0,
      vencido: true,
    });
    expect(calcularEstadoLote(lote(10, "2026-12-02"), 7, HOY)).toMatchObject({
      estado: "vencido",
      diasParaVencer: -1,
      vencido: true,
    });
  });

  it("prioriza vacío e inactivo sobre vencimiento", () => {
    expect(calcularEstadoLote(lote(0, "2026-12-01"), 7, HOY).estado).toBe("vacio");
    expect(calcularEstadoLote(lote(10, "2026-12-01", false), 7, HOY).estado).toBe("inactivo");
  });

  it("solo considera vigente lo activo, con cantidad y no vencido", () => {
    expect(esLoteVigente(lote(1, "2026-12-04"), HOY)).toBe(true);
    expect(esLoteVigente(lote(1, "2026-12-03"), HOY)).toBe(false);
    expect(esLoteVigente(lote(0, "2026-12-04"), HOY)).toBe(false);
    expect(esLoteVigente(lote(1, "2026-12-04", false), HOY)).toBe(false);
  });
});
