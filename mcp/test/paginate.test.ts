import { describe, expect, it } from "vitest";
import { normalizarLimite, normalizarPagina, paginar } from "../src/domain/paginate.ts";

describe("paginate", () => {
  const items = Array.from({ length: 25 }, (_, indice) => indice + 1);

  it("pagina y recorta", () => {
    expect(paginar(items, 10, 2, 100)).toEqual({
      total: 25,
      pagina: 2,
      limite: 10,
      mostrados: 10,
      items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    });
  });

  it("normaliza límites y páginas", () => {
    expect(normalizarLimite(undefined, 100, 20)).toBe(20);
    expect(normalizarLimite(0, 100, 20)).toBe(1);
    expect(normalizarLimite(500, 100, 20)).toBe(100);
    expect(normalizarPagina(undefined)).toBe(1);
    expect(normalizarPagina(-5)).toBe(1);
  });

  it("devuelve vacío si la página se pasa", () => {
    expect(paginar(items, 10, 4, 100).items).toEqual([]);
  });
});
