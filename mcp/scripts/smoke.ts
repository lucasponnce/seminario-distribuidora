import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

interface Llamada {
  nombre: string;
  argumentos: Record<string, unknown>;
}

const LLAMADAS: Llamada[] = [
  { nombre: "resumen_general", argumentos: {} },
  { nombre: "buscar_productos", argumentos: { texto: "cerveza", limite: 3 } },
  { nombre: "buscar_productos", argumentos: { estadoStock: "sin_stock", limite: 3 } },
  { nombre: "obtener_producto", argumentos: { idProducto: 1 } },
  { nombre: "listar_categorias", argumentos: {} },
  { nombre: "historial_precios", argumentos: { limite: 3 } },
  { nombre: "alertas_stock_minimo", argumentos: {} },
  { nombre: "listar_lotes", argumentos: { estado: "por_vencer", dias: 15, limite: 3 } },
  { nombre: "listar_lotes", argumentos: { estado: "vencidos", limite: 3 } },
  { nombre: "movimientos_stock", argumentos: { limite: 3 } },
  { nombre: "listar_ventas", argumentos: { limite: 3 } },
  { nombre: "obtener_venta", argumentos: { idVenta: 1000 } },
  { nombre: "listar_compras", argumentos: { limite: 3 } },
  { nombre: "obtener_compra", argumentos: { idCompra: 100 } },
  { nombre: "listar_devoluciones", argumentos: { estado: "PENDIENTE", limite: 3 } },
  { nombre: "obtener_devolucion", argumentos: { idDevolucion: 23 } },
  { nombre: "listar_clientes", argumentos: { limite: 3 } },
  { nombre: "obtener_cliente", argumentos: { idCliente: 1 } },
  { nombre: "listar_proveedores", argumentos: { limite: 3 } },
  { nombre: "obtener_proveedor", argumentos: { idProveedor: 1 } },
  { nombre: "listar_usuarios", argumentos: { limite: 3 } },
  { nombre: "reporte_ventas", argumentos: {} },
  { nombre: "reporte_compras", argumentos: { desde: "2026-01-01", hasta: "2026-06-30" } },
  { nombre: "reporte_stock", argumentos: { tipo: "minimo", limite: 3 } },
  { nombre: "reporte_stock", argumentos: { tipo: "sin_stock", limite: 3 } },
  { nombre: "reporte_stock", argumentos: { tipo: "movimientos", limite: 3 } },
  { nombre: "estadisticas", argumentos: { tipo: "top_productos", limite: 3 } },
  { nombre: "estadisticas", argumentos: { tipo: "facturacion" } },
  { nombre: "estadisticas", argumentos: { tipo: "top_clientes", limite: 3 } },
];

function textoDe(resultado: Awaited<ReturnType<Client["callTool"]>>): string {
  const contenido = Array.isArray(resultado.content) ? resultado.content : [];
  const bloque = contenido.find(
    (item): item is { type: "text"; text: string } =>
      typeof item === "object" && item !== null && "type" in item && item.type === "text",
  );
  return bloque?.text ?? "";
}

async function main(): Promise<void> {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["dist/index.js"],
    cwd: process.cwd(),
    stderr: "inherit",
  });

  const client = new Client({ name: "distribuidora-smoke", version: "1.0.0" });
  await client.connect(transport);

  try {
    const tools = await client.listTools();
    console.log(`Tools disponibles: ${tools.tools.length}`);
    console.log(tools.tools.map((tool) => `- ${tool.name}`).join("\n"));

    const resources = await client.listResources();
    console.log(`\nResources: ${resources.resources.map((recurso) => recurso.uri).join(", ")}`);

    const prompts = await client.listPrompts();
    console.log(`Prompts: ${prompts.prompts.map((prompt) => prompt.name).join(", ")}`);

    let fallos = 0;

    for (const { nombre, argumentos } of LLAMADAS) {
      const resultado = await client.callTool({ name: nombre, arguments: argumentos });
      const texto = textoDe(resultado);
      const error = Boolean("isError" in resultado && resultado.isError);

      if (error) {
        fallos += 1;
        console.error(`\n✗ ${nombre}: ${texto}`);
        continue;
      }

      let resumen = texto.replace(/\s+/g, " ").slice(0, 180);
      try {
        const data = JSON.parse(texto) as Record<string, unknown>;
        const claves = Object.keys(data).slice(0, 8).join(", ");
        resumen = `claves: ${claves}`;
      } catch {
        // La tool devolvió texto no JSON; mostramos el recorte.
      }

      console.log(`✓ ${nombre} (${texto.length} bytes) — ${resumen}`);
    }

    const glosario = await client.readResource({ uri: "distribuidora://glosario" });
    const contenido = glosario.contents[0];
    const text = contenido && "text" in contenido ? contenido.text : "";
    console.log(`\nGlosario: ${text.length} bytes`);

    if (fallos > 0) {
      console.error(`\n${fallos} tool(s) fallaron.`);
      process.exitCode = 1;
    } else {
      console.log("\nSmoke test OK.");
    }
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error("Smoke test falló:", error);
  process.exit(1);
});
