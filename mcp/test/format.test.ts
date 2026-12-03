import { describe, expect, it } from "vitest";
import {
  coincideTexto,
  diasHasta,
  esVencido,
  fechaBuenosAires,
  money,
  normalizarTexto,
  rangoUltimosDias,
  soloFecha,
  sumarDias,
  toNumber,
} from "../src/domain/format.ts";

describe("format", () => {
  it("normaliza Decimal string a número", () => {
    expect(toNumber("1450.50")).toBe(1450.5);
    expect(toNumber("")).toBe(0);
    expect(toNumber(null)).toBe(0);
    expect(money("21964.8")).toBe(21964.8);
    expect(money("0.105")).toBe(0.11);
  });

  it("normaliza texto sin acentos ni mayúsculas", () => {
    expect(normalizarTexto("  Cerveza Rubia  ")).toBe("cerveza rubia");
    expect(coincideTexto(["Café Martínez"], "cafe martinez")).toBe(true);
    expect(coincideTexto(["Café Martínez"], "martinez")).toBe(true);
    expect(coincideTexto(["Café Martínez"], "vino")).toBe(false);
    expect(coincideTexto(["Café"], undefined)).toBe(true);
  });

  it("toma la fecha de un campo date sin corrimiento", () => {
    expect(soloFecha("2026-12-04T00:00:00.000Z")).toBe("2026-12-04");
    expect(soloFecha("2026-12-04")).toBe("2026-12-04");
  });

  it("calcula días y vencimiento con RN-07", () => {
    expect(diasHasta("2026-12-04", "2026-12-03")).toBe(1);
    expect(diasHasta("2026-12-03", "2026-12-03")).toBe(0);
    expect(diasHasta("2026-12-02", "2026-12-03")).toBe(-1);
    expect(esVencido("2026-12-02", "2026-12-03")).toBe(true);
    expect(esVencido("2026-12-03", "2026-12-03")).toBe(true);
    expect(esVencido("2026-12-04", "2026-12-03")).toBe(false);
  });

  it("suma días y arma rangos", () => {
    expect(sumarDias("2026-12-03", -3)).toBe("2026-11-30");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(rangoUltimosDias(30, "2026-12-03")).toEqual({
      desde: "2026-11-03",
      hasta: "2026-12-03",
    });
  });

  it("usa la zona horaria de Buenos Aires", () => {
    expect(fechaBuenosAires("2026-12-03T02:00:00.000Z")).toBe("2026-12-02");
    expect(fechaBuenosAires("2026-12-03T12:00:00.000Z")).toBe("2026-12-03");
  });
});
