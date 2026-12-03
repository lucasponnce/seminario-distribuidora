import { config as cargarEnv } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

// El proyecto puede ejecutarse desde `mcp/` (npm start), desde la raíz del
// monorepo (opencode/Claude Desktop) o desde `dist/`. Probamos las ubicaciones
// habituales sin pisar variables que ya vengan del entorno del proceso.
const here = dirname(fileURLToPath(import.meta.url));
const candidatos = [
  resolve(here, "../.env"), // dist/ y src/ -> mcp/.env
  resolve(here, "../../.env"), // por si se compila en otra profundidad
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "mcp/.env"),
];

for (const path of candidatos) {
  cargarEnv({ path, override: false, quiet: true });
}

const EnvSchema = z.object({
  DISTRIBUIDORA_API_URL: z
    .string()
    .url("DISTRIBUIDORA_API_URL debe ser una URL válida")
    .default("http://localhost:3000"),
  MCP_USERNAME: z.string().min(1, "MCP_USERNAME es obligatorio"),
  MCP_PASSWORD: z.string().min(1, "MCP_PASSWORD es obligatorio"),
  MCP_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .positive("MCP_TIMEOUT_MS debe ser mayor a cero")
    .default(15_000),
  MCP_MAX_ROWS: z.coerce
    .number()
    .int()
    .positive("MCP_MAX_ROWS debe ser mayor a cero")
    .max(500, "MCP_MAX_ROWS no puede superar 500")
    .default(100),
  MCP_LOG_LEVEL: z
    .enum(["debug", "info", "warn", "error", "silent"])
    .default("info"),
});

export type LogLevel = z.infer<typeof EnvSchema>["MCP_LOG_LEVEL"];

export interface AppConfig {
  apiUrl: string;
  username: string;
  password: string;
  timeoutMs: number;
  maxRows: number;
  logLevel: LogLevel;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const resultado = EnvSchema.safeParse(env);

  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map((issue) => `- ${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `Configuración inválida. Revisá mcp/.env o las variables de entorno:\n${detalle}`,
    );
  }

  return {
    apiUrl: resultado.data.DISTRIBUIDORA_API_URL.replace(/\/+$/, ""),
    username: resultado.data.MCP_USERNAME,
    password: resultado.data.MCP_PASSWORD,
    timeoutMs: resultado.data.MCP_TIMEOUT_MS,
    maxRows: resultado.data.MCP_MAX_ROWS,
    logLevel: resultado.data.MCP_LOG_LEVEL,
  };
}
