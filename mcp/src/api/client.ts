export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  username: string;
  password: string;
  timeoutMs: number;
}

/**
 * Cliente HTTP de solo lectura contra la API de la distribuidora.
 * Deliberadamente no expone métodos para POST/PATCH/DELETE (salvo el login).
 */
export class ApiClient {
  private token?: string;
  private expiresAt = 0;
  private loginEnCurso?: Promise<string>;

  constructor(private readonly options: ApiClientOptions) {}

  async get<T>(path: string, params: QueryParams = {}): Promise<T> {
    let reintentado = false;

    while (true) {
      const token = await this.obtenerToken();
      const response = await this.fetchConTimeout(path, params, token);

      // El token pudo vencer o haberse invalidado: renovamos una sola vez.
      if (response.status === 401 && !reintentado) {
        reintentado = true;
        this.token = undefined;
        this.expiresAt = 0;
        continue;
      }

      if (!response.ok) throw await this.armarError(response);

      if (response.status === 204) return undefined as T;

      return (await response.json()) as T;
    }
  }

  private async obtenerToken(): Promise<string> {
    if (this.token && Date.now() < this.expiresAt - 30_000) return this.token;
    return this.login();
  }

  private async login(): Promise<string> {
    if (this.loginEnCurso) return this.loginEnCurso;

    const promesa = this.ejecutarLogin();
    this.loginEnCurso = promesa;

    try {
      return await promesa;
    } finally {
      if (this.loginEnCurso === promesa) this.loginEnCurso = undefined;
    }
  }

  private async ejecutarLogin(): Promise<string> {
    const response = await this.fetchConTimeout("/auth/login", {}, undefined, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: this.options.username,
        password: this.options.password,
      }),
    });

    if (!response.ok) {
      const error = await this.armarError(response);
      if (response.status === 401) {
        throw new ApiError(
          401,
          "No se pudo autenticar contra la API. Revisá MCP_USERNAME y MCP_PASSWORD.",
        );
      }
      throw error;
    }

    const data = (await response.json()) as { access_token?: unknown };
    if (typeof data.access_token !== "string" || data.access_token.length === 0) {
      throw new ApiError(500, "La API no devolvió un access_token válido en /auth/login.");
    }

    this.token = data.access_token;
    this.expiresAt = fechaExpiracion(data.access_token) ?? Date.now() + 5 * 60_000;
    return this.token;
  }

  private async fetchConTimeout(
    path: string,
    params: QueryParams,
    token: string | undefined,
    init: RequestInit = {},
  ): Promise<Response> {
    const url = new URL(path, `${this.options.baseUrl}/`);

    for (const [clave, valor] of Object.entries(params)) {
      if (valor === undefined || valor === null || valor === "") continue;
      url.searchParams.set(clave, String(valor));
    }

    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);

    try {
      return await fetch(url, {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError")
      ) {
        throw new ApiError(
          0,
          `La API no respondió en ${this.options.timeoutMs} ms (${this.options.baseUrl}).`,
        );
      }
      throw new ApiError(
        0,
        `No se pudo conectar con la API en ${this.options.baseUrl}. Verificá que el backend esté levantado.`,
      );
    }
  }

  private async armarError(response: Response): Promise<ApiError> {
    const texto = (await response.text().catch(() => "")).slice(0, 500);
    const detalle = extraerMensaje(texto);

    if (response.status === 401) {
      return new ApiError(401, "La API rechazó las credenciales o el token venció.", detalle);
    }
    if (response.status === 403) {
      return new ApiError(
        403,
        `El usuario configurado no tiene permisos para esta consulta.${detalle ? ` Detalle: ${detalle}` : ""}`,
        detalle,
      );
    }
    if (response.status === 404) {
      return new ApiError(404, `No se encontró el recurso solicitado.${detalle ? ` Detalle: ${detalle}` : ""}`, detalle);
    }
    if (response.status === 409) {
      return new ApiError(409, `La API devolvió un conflicto.${detalle ? ` Detalle: ${detalle}` : ""}`, detalle);
    }
    if (response.status === 429) {
      return new ApiError(
        429,
        "La API está limitando las solicitudes (por ejemplo, demasiados intentos de login). Esperá un momento y reintentá.",
        detalle,
      );
    }
    if (response.status >= 500) {
      return new ApiError(
        response.status,
        `La API respondió con un error interno (${response.status}).${detalle ? ` Detalle: ${detalle}` : ""}`,
        detalle,
      );
    }

    return new ApiError(
      response.status,
      `La API respondió ${response.status}${detalle ? `: ${detalle}` : "."}`,
      detalle,
    );
  }
}

function extraerMensaje(texto: string): string {
  if (!texto) return "";
  try {
    const json = JSON.parse(texto) as { message?: unknown; error?: unknown };
    if (Array.isArray(json.message)) return json.message.map(String).join("; ");
    if (typeof json.message === "string") return json.message;
    if (typeof json.error === "string") return json.error;
  } catch {
    // El cuerpo no era JSON: devolvemos el texto plano.
  }
  return texto;
}

function fechaExpiracion(token: string): number | undefined {
  const partes = token.split(".");
  if (partes.length < 2 || !partes[1]) return undefined;

  try {
    const payload = JSON.parse(
      Buffer.from(partes[1], "base64url").toString("utf8"),
    ) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * 1000 : undefined;
  } catch {
    return undefined;
  }
}
