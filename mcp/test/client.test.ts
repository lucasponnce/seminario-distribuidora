import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClient, ApiError } from "../src/api/client.ts";

function token(expiraEnSegundos = 3600): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({ sub: 1, exp: Math.floor(Date.now() / 1000) + expiraEnSegundos }),
  ).toString("base64url");
  return `${header}.${payload}.firma`;
}

function respuesta(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const opciones = {
  baseUrl: "http://api.test",
  username: "admin",
  password: "secreto",
  timeoutMs: 2_000,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ApiClient", () => {
  it("hace login una sola vez y reutiliza el token", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/login")) return respuesta({ access_token: token() });
      return respuesta([{ idProducto: 1 }]);
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new ApiClient(opciones);
    await client.get("/products");
    await client.get("/products");

    const logins = fetchMock.mock.calls.filter(([input]) =>
      String(input).endsWith("/auth/login"),
    );
    expect(logins).toHaveLength(1);
  });

  it("renueva el token y reintenta una vez ante 401", async () => {
    let gets = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/login")) return respuesta({ access_token: token() });
      gets += 1;
      if (gets === 1) return respuesta({ message: "No autorizado" }, 401);
      return respuesta([{ idProducto: 1 }]);
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new ApiClient(opciones);
    await expect(client.get("/products")).resolves.toEqual([{ idProducto: 1 }]);

    const logins = fetchMock.mock.calls.filter(([input]) =>
      String(input).endsWith("/auth/login"),
    );
    expect(logins).toHaveLength(2);
    expect(gets).toBe(2);
  });

  it("envía solo los query params definidos", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/login")) return respuesta({ access_token: token() });
      return respuesta({ items: [], total: 0, page: 2, limit: 10 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new ApiClient(opciones);
    await client.get("/stock/movimientos", {
      idProducto: 1,
      tipo: undefined,
      page: 2,
      motivo: null,
    });

    const llamada = fetchMock.mock.calls.find(([input]) =>
      String(input).includes("/stock/movimientos"),
    );
    expect(llamada).toBeDefined();
    const url = new URL(String(llamada?.[0]));
    expect(url.searchParams.get("idProducto")).toBe("1");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.has("tipo")).toBe(false);
    expect(url.searchParams.has("motivo")).toBe(false);
  });

  it("traduce 403 a un error de permisos", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/login")) return respuesta({ access_token: token() });
      return respuesta({ message: "Forbidden resource" }, 403);
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new ApiClient(opciones);
    await expect(client.get("/users")).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining("permisos"),
    });

    await expect(client.get("/users")).rejects.toBeInstanceOf(ApiError);
  });

  it("traduce 404 a un mensaje claro", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/login")) return respuesta({ access_token: token() });
      return respuesta({ message: "Venta no encontrada" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new ApiClient(opciones);
    await expect(client.get("/sales/9999")).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining("No se encontró"),
    });
  });
});
