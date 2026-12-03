# Servidor MCP de solo lectura — Distribuidora

Este documento describe el servidor [MCP](https://modelcontextprotocol.io/) agregado al monorepo bajo `mcp/`. Es la documentación de referencia de este componente; la fuente de requisitos del producto sigue siendo `docs/Producto SW - Distribuidora.pdf`.

## 1. Objetivo y alcance

Exponer la información de la distribuidora (catálogo, stock, lotes, ventas, compras, devoluciones, maestros, reportes y estadísticas) a clientes MCP como OpenCode, Claude y el MCP Inspector, **sin acceso directo a PostgreSQL y sin posibilidad de modificar datos**.

```
Cliente MCP (OpenCode, Claude Desktop, Claude Code, Inspector)
        │  stdio
        ▼
   mcp/ (Node + TypeScript)
        │  GET + JWT
        ▼
Backend NestJS :3000 ──► PostgreSQL
```

Decisiones de diseño:

- El único módulo HTTP es `src/api/client.ts`; expone `login()` y `get()`. No hay métodos `POST`/`PATCH`/`DELETE` de negocio.
- El backend **no se modificó**: no se agregaron endpoints, filtros ni paginación nueva. Los filtros que la API no soporta se aplican en el cliente MCP.
- Todo el texto y los mensajes de error visibles para el usuario están en español; las fechas se interpretan y muestran en `America/Argentina/Buenos_Aires`.
- Cada tool declara `annotations.readOnlyHint: true`.

## 2. Estructura del paquete

```
mcp/
  src/
    api/          cliente HTTP, cache de token y endpoints tipados
    domain/       tipos, formato, fechas, stock, mappers y paginación
    tools/        registro de las 23 tools
    resources/    glosario y esquema
    prompts/      prompts operativos
    config.ts     carga y validación de entorno con zod
    logger.ts     logs a stderr
    server.ts     McpServer + registro de tools/resources/prompts
    index.ts      bootstrap del transporte stdio
  test/           tests unitarios (vitest)
  scripts/        smoke test end-to-end
  .env.example    plantilla de configuración
  README.md       referencia rápida del paquete
```

Stack: Node >= 20 (probado con 24), TypeScript 5.9, `@modelcontextprotocol/sdk` ^1.32.2, `zod` ^4.1.13, `dotenv` ^17.2.3, `vitest` y `tsx`.

## 3. Instalación y configuración

```bash
cd mcp
npm install
cp .env.example .env
# completar MCP_PASSWORD (en el seed: Admin123! para admin)
npm run build
```

### Variables de entorno

| Variable | Obligatoria | Default | Descripción |
|---|---|---|---|
| `DISTRIBUIDORA_API_URL` | no | `http://localhost:3000` | URL base de la API. Se valida como URL y se le quitan las barras finales. |
| `MCP_USERNAME` | sí | — | Usuario de la API. |
| `MCP_PASSWORD` | sí | — | Contraseña del usuario. |
| `MCP_TIMEOUT_MS` | no | `15000` | Timeout por request. |
| `MCP_MAX_ROWS` | no | `100` | Tope de filas por tool (máximo 500). |
| `MCP_LOG_LEVEL` | no | `info` | `debug`, `info`, `warn`, `error` o `silent`. |

La carga se hace en `src/config.ts`. Prueba, en orden y sin sobrescribir lo que ya venga del proceso (`override: false`):

1. `mcp/.env` (resuelto desde `src/` o `dist/`),
2. `.env` del directorio actual,
3. `mcp/.env` del directorio actual.

Por eso el servidor funciona tanto si se ejecuta desde `mcp/` como desde la raíz del repo. `mcp/.env` está ignorado por git: no commitear credenciales.

### Autenticación

- Se hace `POST /auth/login` una sola vez y el JWT se guarda en memoria.
- Si una respuesta es `401`, se descarta el token, se hace login de nuevo y se reintenta **una sola vez**.
- Los logins concurrentes comparten una única promesa, para no golpear el límite de 5 logins/minuto del backend.
- Nunca se loguean contraseñas ni tokens. Todos los logs van a `stderr` (en stdio, `stdout` es del protocolo).

## 4. Tools expuestas

Son 23 en total. Los listados devuelven `{ total, pagina, limite, mostrados, items }` y respetan `MCP_MAX_ROWS`. Los montos que llegan como `Decimal` se convierten a `number`.

### Entrada

| Tool | Descripción |
|---|---|
| `resumen_general` | Vista rápida: catálogo y stock, facturación del período, compras históricas y del período, devoluciones, lotes por vencer/vencidos y alertas principales. |

### Catálogo

| Tool | Descripción |
|---|---|
| `buscar_productos` | Busca por texto (código, descripción o categoría), categoría o estado de stock (`con_stock`, `bajo_minimo`, `sin_stock`). |
| `obtener_producto` | Producto con precios, stock y el estado de todos sus lotes. |
| `listar_categorias` | Categorías con cantidad de productos activos y stock disponible total. |
| `historial_precios` | Cambios de precio (costo, venta y mayorista) con producto, usuario y fecha. |

### Stock

| Tool | Descripción |
|---|---|
| `alertas_stock_minimo` | Productos en o bajo el mínimo según `stockDisponible`. |
| `listar_lotes` | Lotes filtrables por producto, texto y estado: `vigentes`, `por_vencer`, `vencidos`, `vacios`, `inactivos`, `todos`. |
| `movimientos_stock` | Movimientos paginados con producto, lote, usuario y stock anterior/nuevo. |

### Comercial

| Tool | Descripción |
|---|---|
| `listar_ventas` | Ventas por rango (default 30 días), estado, cliente o vendedor. Incluye `totalFacturado` separado del total general. |
| `obtener_venta` | Detalle completo con líneas y lotes asignados a cada línea. |
| `listar_compras` | Compras por rango, estado, proveedor o usuario. |
| `obtener_compra` | Detalle completo con líneas, lote y vencimiento. |
| `listar_devoluciones` | Devoluciones por estado, venta o rango de fechas. |
| `obtener_devolucion` | Detalle con venta, cliente, motivo, usuarios y productos. |

### Maestros

| Tool | Descripción |
|---|---|
| `listar_clientes` / `obtener_cliente` | Clientes por texto, localidad o provincia. |
| `listar_proveedores` / `obtener_proveedor` | Proveedores por texto. |
| `listar_usuarios` | Usuarios por rol. Requiere un usuario administrador. |

### Reportes y estadísticas

| Tool | Descripción |
|---|---|
| `reporte_ventas` | Operaciones, monto total, monto facturado, por estado y serie diaria; detalle opcional. |
| `reporte_compras` | Operaciones, monto total, por estado y serie diaria; detalle opcional. |
| `reporte_stock` | `minimo`, `sin_stock` o `movimientos`. |
| `estadisticas` | `top_productos`, `facturacion` o `top_clientes`. |

## 5. Recursos y prompts

### Recursos

| URI | Contenido |
|---|---|
| `distribuidora://glosario` | Semántica de stock, RN-07/RN-15, estados de ventas/compras/devoluciones, bajas lógicas y roles. |
| `distribuidora://esquema` | Entidades, relaciones y endpoints de la API que consume el MCP. |

### Prompts

| Prompt | Descripción |
|---|---|
| `analizar_stock` | Alertas de mínimo + lotes por vencer/vencidos, prioridades de reposición y acciones. |
| `resumen_del_dia` | Parte diario con facturación, compras, devoluciones y alertas. |
| `analizar_ventas` | Análisis por período y cliente (acepta `desde`, `hasta` e `idCliente`). |

En OpenCode los prompts quedan como comandos, por ejemplo `/distribuidora:analizar_stock`.

## 6. Reglas de negocio que respeta el MCP

- `stockDisponible` = suma de **lotes activos no vencidos**. Es el stock vendible y el que usan alertas, reportes y validación de venta.
- `stockActual` = stock total; incluye lotes vencidos e inactivos.
- **RN-07**: un lote que vence hoy ya se considera vencido.
- **RN-15**: `stockDisponible` solo incluye vencimiento posterior a hoy.
- Los estados calculados son `vigente`, `por_vencer` (7 días por defecto, configurable), `vencido`, `vacio` e `inactivo`.
- Solo las ventas `CONFIRMADA` y `ENTREGADA` cuentan como facturación. El reporte de ventas de la API incluye todas; por eso se expone `totalFacturado` separado. Para facturación oficial, usar `estadisticas` tipo `facturacion`.
- Las bajas son lógicas (`activo: false`); los listados muestran activos por defecto y ofrecen `incluirInactivos`.
- Las fechas de filtro son `YYYY-MM-DD` y se interpretan en horario de Buenos Aires. Los filtros de texto ignoran mayúsculas y acentos.
- Los lotes se crean con cantidad 0; la cantidad se gestiona con ajustes de stock. El producto de un lote no se puede cambiar.

## 7. Registro en clientes

Los tres archivos ya están creados en este entorno. Ninguno contiene secretos: el servidor lee `mcp/.env` por su propia ruta.

### OpenCode (V2)

Archivo: `opencode.jsonc` en la raíz del repo.

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "distribuidora": {
        "type": "local",
        "command": ["node", "mcp/dist/index.js"],
        "cwd": ".",
        "protocol": "legacy"
      }
    }
  }
}
```

`protocol: "legacy"` evita el sondeo de la revisión 2026-07-28, que este SDK no implementa. Con Code Mode (default de V2), las tools quedan bajo `tools.distribuidora.*`. Verificación: `opencode mcp list` → `✓ distribuidora connected`.

### Claude Code

Archivo: `.mcp.json` en la raíz del repo (scope `project`, creado con `claude mcp add --scope project`).

```json
{
  "mcpServers": {
    "distribuidora": {
      "type": "stdio",
      "command": "/home/zappa/.nvm/versions/node/v24.16.0/bin/node",
      "args": ["/home/zappa/Desktop/workspace/seminario-distribuidora/mcp/dist/index.js"],
      "env": {}
    }
  }
}
```

Estado inicial: `Pending approval`. Se habilita ejecutando `claude` en el repo y aprobando el server (o desde `/mcp`).

### Claude Desktop

Archivo: `~/.config/Claude/claude_desktop_config.json`.

```json
{
  "mcpServers": {
    "distribuidora": {
      "command": "/home/zappa/.nvm/versions/node/v24.16.0/bin/node",
      "args": ["/home/zappa/Desktop/workspace/seminario-distribuidora/mcp/dist/index.js"]
    }
  }
}
```

Se usa la ruta absoluta de Node porque las aplicaciones de escritorio no heredan el PATH de nvm. Después de instalar o actualizar la app, hay que **cerrarla por completo y volver a abrirla**. Si se instala por Flatpak o Snap, la ruta del config cambia:

- Flatpak: `~/.var/app/com.anthropic.Claude/config/Claude/claude_desktop_config.json`
- Snap: `~/snap/claude/current/.config/Claude/claude_desktop_config.json`

> Si se actualiza la versión de Node instalada por nvm, hay que actualizar la ruta del ejecutable en `.mcp.json` y en la configuración de Claude Desktop.

### MCP Inspector

```bash
cd mcp
npm run build
npm run inspector
```

## 8. Verificación

Comandos y resultados de la implementación actual:

| Comando | Resultado |
|---|---|
| `npm run typecheck` | sin errores |
| `npm test` | 5 archivos, 20 tests OK |
| `npm run build` | compila a `mcp/dist/` |
| `npm run smoke` | 23 tools, 2 recursos, 3 prompts; 29 llamadas a tools contra la API real; `Smoke test OK.` |
| `opencode mcp list` | `✓ distribuidora connected` |

El smoke test (`mcp/scripts/smoke.ts`) levanta el servidor por stdio con un cliente MCP real, lista tools/resources/prompts, ejecuta al menos una consulta de cada grupo y lee el glosario. Requiere backend y `mcp/.env` configurados.

## 9. Seguridad

- Solo lectura **por construcción**: `ApiClient` no expone escritura.
- Reutiliza un usuario administrador del seed. El token tiene permisos de escritura, pero el MCP nunca los usa. Para producción conviene un usuario o API key de solo lectura.
- El JWT se cachea en memoria; no se persiste en disco.
- Los logs van a `stderr`; `stdout` queda reservado para el protocolo MCP.
- Nunca se loguean credenciales ni tokens.
- Errores HTTP se traducen a mensajes en español (`401`, `403`, `404`, `409`, `429`, `5xx`, timeout y conexión).

## 10. Troubleshooting

| Síntoma | Causa probable / acción |
|---|---|
| `No se pudo conectar con la API` | Backend caído o `DISTRIBUIDORA_API_URL` incorrecta. |
| `No se pudo autenticar` | Revisar `MCP_USERNAME` y `MCP_PASSWORD` en `mcp/.env`. |
| `El usuario configurado no tiene permisos` | Categorías, usuarios, reportes, estadísticas e historial de precios requieren administrador. |
| `La API está limitando las solicitudes` | Demasiados logins seguidos; esperar un minuto. |
| El cliente no ve las tools | Correr `npm run build` y revisar la ruta a `dist/index.js`. |
| Claude Code muestra `Pending approval` | Ejecutar `claude` en el repo y aprobar el server. |
| Claude Desktop no muestra el server | Cerrar la app por completo; verificar el path del config según el método de instalación. |
