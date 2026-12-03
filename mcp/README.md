# Distribuidora MCP

Servidor [MCP](https://modelcontextprotocol.io/) **de solo lectura** que consume la API REST del backend de la distribuidora y expone tools para consultar productos, stock, lotes, ventas, compras, devoluciones, clientes, proveedores, reportes y estadísticas.

No accede a PostgreSQL directamente y no modifica datos: el cliente HTTP solo implementa `GET` (más `POST /auth/login` para autenticarse).

```
Cliente MCP (opencode, Claude Desktop, Inspector)
        │ stdio
        ▼
   mcp/ (Node + TypeScript)
        │ GET + JWT
        ▼
Backend NestJS :3000 ──► PostgreSQL
```

## Requisitos

- Node.js >= 20 (probado con Node 24).
- El backend levantado y accesible (por defecto `http://localhost:3000`).
- Un usuario de la API con permisos de lectura. En el seed: `admin` / `Admin123!`.

## Instalación

```bash
cd mcp
npm install
cp .env.example .env
# completá MCP_PASSWORD en .env
npm run build
```

`mcp/.env` está ignorado por git (el `.gitignore` raíz ignora `.env` en cualquier carpeta). No commitees credenciales.

### Variables de entorno

| Variable | Obligatoria | Default | Descripción |
|---|---|---|---|
| `DISTRIBUIDORA_API_URL` | no | `http://localhost:3000` | URL base del backend. |
| `MCP_USERNAME` | sí | — | Usuario de la API. |
| `MCP_PASSWORD` | sí | — | Contraseña del usuario. |
| `MCP_TIMEOUT_MS` | no | `15000` | Timeout por request. |
| `MCP_MAX_ROWS` | no | `100` | Tope de filas por tool (máx. 500). |
| `MCP_LOG_LEVEL` | no | `info` | `debug`, `info`, `warn`, `error` o `silent`. |

Las variables del proceso tienen prioridad sobre `mcp/.env`.

## Scripts

```bash
npm run typecheck   # chequeo de tipos
npm run build       # compila a dist/
npm test            # tests unitarios (vitest)
npm run smoke       # prueba end-to-end contra el backend real
npm run inspector   # abre el MCP Inspector
npm start           # ejecuta dist/index.js por stdio
npm run dev         # ejecuta src/index.ts con tsx
```

`npm run smoke` levanta el servidor por stdio, lista tools/resources/prompts y ejecuta una consulta de cada grupo contra la API. Requiere el backend y `mcp/.env` configurados.

## Registro en clientes

### opencode V2

En `opencode.jsonc` del proyecto (o global):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "distribuidora": {
        "type": "local",
        "command": ["node", "mcp/dist/index.js"],
        "cwd": "."
      }
    }
  }
}
```

El servidor carga `mcp/.env` solo, así que no hace falta pasar credenciales. Si preferís inyectarlas desde el entorno del cliente:

```jsonc
"environment": {
  "MCP_USERNAME": "admin",
  "MCP_PASSWORD": "{env:MCP_PASSWORD}"
}
```

### Claude Desktop

En `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "distribuidora": {
      "command": "node",
      "args": ["/ruta/absoluta/al/repo/mcp/dist/index.js"]
    }
  }
}
```

### Inspector

```bash
cd mcp
npm run build
npm run inspector
```

## Tools

Todas son de consulta y tienen `readOnlyHint: true`. Los listados devuelven `{ total, pagina, limite, mostrados, items }` y respetan `MCP_MAX_ROWS`.

### Entrada

| Tool | Descripción |
|---|---|
| `resumen_general` | Catálogo y stock, facturación del período (solo CONFIRMADA/ENTREGADA), compras históricas y del período, devoluciones, lotes por vencer/vencidos y alertas principales. |

### Catálogo

| Tool | Descripción |
|---|---|
| `buscar_productos` | Busca por texto, categoría o estado de stock (`con_stock`, `bajo_minimo`, `sin_stock`). |
| `obtener_producto` | Producto + estado de todos sus lotes. |
| `listar_categorias` | Categorías con productos activos y stock disponible total. |
| `historial_precios` | Cambios de precio con producto, usuario y fecha. |

### Stock

| Tool | Descripción |
|---|---|
| `alertas_stock_minimo` | Productos en o bajo el mínimo según `stockDisponible`. |
| `listar_lotes` | Lotes por producto/texto/estado: `vigentes`, `por_vencer`, `vencidos`, `vacios`, `inactivos`, `todos`. |
| `movimientos_stock` | Movimientos paginados con producto, lote, usuario y stock anterior/nuevo. |

### Comercial

| Tool | Descripción |
|---|---|
| `listar_ventas` | Ventas por rango (default 30 días), estado, cliente o vendedor. |
| `obtener_venta` | Detalle completo con líneas y lotes asignados. |
| `listar_compras` | Compras por rango, estado, proveedor o usuario. |
| `obtener_compra` | Detalle completo con líneas, lote y vencimiento. |
| `listar_devoluciones` | Devoluciones por estado, venta o rango de fechas. |
| `obtener_devolucion` | Detalle completo con venta, cliente y productos. |

### Maestros

| Tool | Descripción |
|---|---|
| `listar_clientes` / `obtener_cliente` | Clientes por texto, localidad o provincia. |
| `listar_proveedores` / `obtener_proveedor` | Proveedores por texto. |
| `listar_usuarios` | Usuarios por rol (requiere administrador). |

### Reportes y estadísticas

| Tool | Descripción |
|---|---|
| `reporte_ventas` | Totales, facturado, por estado y serie diaria; detalle opcional. |
| `reporte_compras` | Totales, por estado y serie diaria; detalle opcional. |
| `reporte_stock` | `minimo`, `sin_stock` o `movimientos`. |
| `estadisticas` | `top_productos`, `facturacion` o `top_clientes`. |

## Recursos

- `distribuidora://glosario`: reglas de negocio (stock, RN-07/RN-15, estados, bajas lógicas, roles).
- `distribuidora://esquema`: entidades, relaciones y endpoints usados.

## Prompts

- `analizar_stock`: alertas de mínimo + lotes por vencer/vencidos + prioridades de reposición.
- `resumen_del_dia`: parte diario con facturación, compras, devoluciones y alertas.
- `analizar_ventas`: análisis de ventas por período y cliente.

## Reglas de negocio que respeta el MCP

- `stockDisponible` = suma de lotes activos **no vencidos**. Es el stock vendible.
- `stockActual` = total, incluye lotes vencidos e inactivos.
- **RN-07**: un lote que vence hoy ya está vencido.
- Solo ventas `CONFIRMADA` y `ENTREGADA` cuentan como facturación.
- Las bajas son lógicas (`activo: false`); `incluirInactivos` permite verlas.
- Las fechas de filtro son `YYYY-MM-DD` y se interpretan en horario de Buenos Aires.
- Los montos Decimal de la API se normalizan a `number`.

## Seguridad

- **Solo lectura por construcción**: `ApiClient` no tiene métodos de escritura.
- El JWT se cachea en memoria y se renueva solo ante `401`; evita el límite de 5 logins/minuto.
- Los logs van **siempre a stderr** (stdout es el canal del protocolo MCP).
- Nunca se loguean contraseñas ni tokens.
- Al reutilizar un administrador, el token tiene permisos de escritura aunque el MCP no los use. Para un entorno real conviene un rol o API key de solo lectura.

## Estructura

```
mcp/
  src/
    api/          cliente HTTP, cache de token, endpoints tipados
    domain/       tipos, formato, fechas, stock, mappers, paginación
    tools/        registro de las 23 tools
    resources/    glosario y esquema
    prompts/      prompts operativos
    config.ts     validación de entorno con zod
    logger.ts     logs a stderr
    server.ts     McpServer + registro
    index.ts      bootstrap stdio
  test/           tests unitarios
  scripts/        smoke test end-to-end
```

## Troubleshooting

- **`No se pudo conectar con la API`**: verificá que el backend esté levantado en `DISTRIBUIDORA_API_URL`.
- **`No se pudo autenticar`**: revisá `MCP_USERNAME` y `MCP_PASSWORD`; el seed usa `admin` / `Admin123!`.
- **`El usuario configurado no tiene permisos`**: categorías, usuarios, reportes, estadísticas e historial de precios requieren administrador.
- **`La API está limitando las solicitudes`**: se hicieron demasiados logins seguidos; esperá un minuto.
- **El cliente no ve las tools**: ejecutá `npm run build` y revisá que la ruta de `dist/index.js` sea correcta.
