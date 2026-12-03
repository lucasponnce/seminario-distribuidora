import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { coincideTexto } from "../domain/format.js";
import {
  mapearCliente,
  mapearProveedor,
  mapearUsuario,
} from "../domain/mappers.js";
import { ejecutar, paginarResultado, type ToolContext } from "./helpers.js";

const Rol = z.enum(["ADMINISTRADOR", "VENDEDOR", "ENCARGADO_STOCK", "ENCARGADO_DEVOLUCION"]);

export function registrarMaestros(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "listar_clientes",
    {
      title: "Listar clientes",
      description:
        "Lista clientes con razón social, CUIT, contacto, ubicación y estado. " +
        "Se puede buscar por texto y filtrar por localidad/provincia.",
      inputSchema: {
        texto: z.string().trim().min(1).optional().describe("Buscar en razón social, CUIT, email, teléfono o dirección."),
        localidad: z.string().trim().min(1).optional().describe("Filtrar por localidad."),
        provincia: z.string().trim().min(1).optional().describe("Filtrar por provincia."),
        incluirInactivos: z.boolean().optional().default(false).describe("Incluir clientes dados de baja lógica."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de clientes."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ texto, localidad, provincia, incluirInactivos, limite, pagina }) =>
      ejecutar(ctx, "listar_clientes", async () => {
        const clientes = await ctx.api.clientes();
        const filtrados = clientes
          .filter((cliente) => incluirInactivos || cliente.activo)
          .filter((cliente) => coincideTexto(
            [cliente.razonSocial, cliente.cuit, cliente.email, cliente.telefono, cliente.direccion],
            texto,
          ))
          .filter((cliente) => coincideTexto([cliente.localidad], localidad))
          .filter((cliente) => coincideTexto([cliente.provincia], provincia))
          .sort((a, b) => a.razonSocial.localeCompare(b.razonSocial));

        return {
          filtros: {
            texto: texto ?? null,
            localidad: localidad ?? null,
            provincia: provincia ?? null,
            incluirInactivos,
          },
          ...paginarResultado(filtrados.map(mapearCliente), limite, pagina, ctx.maxRows),
        };
      }),
  );

  server.registerTool(
    "obtener_cliente",
    {
      title: "Obtener cliente",
      description: "Devuelve el detalle de un cliente por ID.",
      inputSchema: {
        idCliente: z.coerce.number().int().positive().describe("ID del cliente."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idCliente }) =>
      ejecutar(ctx, "obtener_cliente", async () => mapearCliente(await ctx.api.cliente(idCliente))),
  );

  server.registerTool(
    "listar_proveedores",
    {
      title: "Listar proveedores",
      description:
        "Lista proveedores con razón social, CUIT, contacto, dirección y estado. Se puede buscar por texto.",
      inputSchema: {
        texto: z.string().trim().min(1).optional().describe("Buscar en razón social, CUIT, email, teléfono o dirección."),
        incluirInactivos: z.boolean().optional().default(false).describe("Incluir proveedores dados de baja lógica."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de proveedores."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ texto, incluirInactivos, limite, pagina }) =>
      ejecutar(ctx, "listar_proveedores", async () => {
        const proveedores = await ctx.api.proveedores();
        const filtrados = proveedores
          .filter((proveedor) => incluirInactivos || proveedor.activo)
          .filter((proveedor) => coincideTexto(
            [proveedor.razonSocial, proveedor.cuit, proveedor.email, proveedor.telefono, proveedor.direccion],
            texto,
          ))
          .sort((a, b) => a.razonSocial.localeCompare(b.razonSocial));

        return {
          filtros: { texto: texto ?? null, incluirInactivos },
          ...paginarResultado(filtrados.map(mapearProveedor), limite, pagina, ctx.maxRows),
        };
      }),
  );

  server.registerTool(
    "obtener_proveedor",
    {
      title: "Obtener proveedor",
      description: "Devuelve el detalle de un proveedor por ID.",
      inputSchema: {
        idProveedor: z.coerce.number().int().positive().describe("ID del proveedor."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ idProveedor }) =>
      ejecutar(ctx, "obtener_proveedor", async () => mapearProveedor(await ctx.api.proveedor(idProveedor))),
  );

  server.registerTool(
    "listar_usuarios",
    {
      title: "Listar usuarios",
      description:
        "Lista usuarios del sistema con rol, contacto y estado. Requiere que el usuario configurado sea administrador.",
      inputSchema: {
        rol: Rol.optional().describe("Filtrar por rol."),
        incluirInactivos: z.boolean().optional().default(false).describe("Incluir usuarios dados de baja lógica."),
        limite: z.coerce.number().int().positive().optional().describe("Cantidad máxima de usuarios."),
        pagina: z.coerce.number().int().positive().optional().describe("Número de página, desde 1."),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ rol, incluirInactivos, limite, pagina }) =>
      ejecutar(ctx, "listar_usuarios", async () => {
        const usuarios = await ctx.api.usuarios();
        const filtrados = usuarios
          .filter((usuario) => incluirInactivos || usuario.activo)
          .filter((usuario) => (rol === undefined ? true : usuario.rol === rol))
          .sort((a, b) => `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`));

        return {
          filtros: { rol: rol ?? null, incluirInactivos },
          ...paginarResultado(filtrados.map(mapearUsuario), limite, pagina, ctx.maxRows),
        };
      }),
  );
}
