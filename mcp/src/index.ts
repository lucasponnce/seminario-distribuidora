#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ApiClient } from "./api/client.js";
import { DistribuidoraApi } from "./api/endpoints.js";
import { loadConfig } from "./config.js";
import { crearLogger } from "./logger.js";
import { crearServidor } from "./server.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = crearLogger(config.logLevel);

  const client = new ApiClient({
    baseUrl: config.apiUrl,
    username: config.username,
    password: config.password,
    timeoutMs: config.timeoutMs,
  });
  const api = new DistribuidoraApi(client);
  const server = crearServidor({ api, maxRows: config.maxRows, logger });

  const transport = new StdioServerTransport();
  await server.connect(transport);

  logger.info(`Servidor MCP conectado por stdio. API: ${config.apiUrl}`);

  const cerrar = async () => {
    logger.info("Cerrando servidor MCP.");
    await server.close().catch(() => undefined);
    process.exit(0);
  };

  process.once("SIGINT", cerrar);
  process.once("SIGTERM", cerrar);
}

main().catch((error: unknown) => {
  const mensaje = error instanceof Error ? error.message : String(error);
  process.stderr.write(`[distribuidora-mcp] [error] No se pudo iniciar: ${mensaje}\n`);
  process.exit(1);
});
