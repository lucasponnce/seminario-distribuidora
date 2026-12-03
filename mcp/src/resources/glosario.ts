import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const GLOSARIO = `# Glosario y reglas de negocio — Distribuidora

Este servidor MCP es **de solo lectura**. Consulta la API REST de la distribuidora;
no modifica datos.

## Stock: dos números distintos

- **stockActual**: stock total del producto. Incluye lotes vencidos y lotes inactivos.
  No sirve para decidir si se puede vender.
- **stockDisponible**: suma de las cantidades de lotes **activos** y **no vencidos**.
  Es el stock realmente vendible y el que usan las alertas, reportes y la validación de ventas.

## Vencimientos (RN-07 / RN-15)

- **RN-07**: un lote que vence **hoy** ya se considera vencido.
- **RN-15**: stockDisponible = suma de lotes activos con vencimiento posterior a hoy.
- Estados calculados por este MCP:
  - \`vigente\`: activo, cantidad > 0 y vence después de hoy.
  - \`por_vencer\`: activo, cantidad > 0 y vence dentro de los próximos 7 días (configurable).
  - \`vencido\`: activo, cantidad > 0 y vencimiento hoy o anterior.
  - \`vacio\`: activo y cantidad 0.
  - \`inactivo\`: dado de baja lógica.

## Lotes

- Un lote se crea con cantidad 0. La cantidad se gestiona con ajustes de stock.
- Solo se puede editar el número de lote y la fecha de vencimiento. El producto queda fijo.
- No se puede dar de baja un lote con cantidad mayor a 0.

## Ventas

- Estados: PENDIENTE, CONFIRMADA, ENTREGADA, CANCELADA.
- **Solo CONFIRMADA y ENTREGADA cuentan como facturación.**
- El reporte de ventas de la API incluye todos los estados; por eso este MCP agrega
  \`totalFacturado\` y \`porEstado\`. Para facturación oficial usá \`estadisticas\` tipo \`facturacion\`.

## Compras

- Estados: PENDIENTE, CONFIRMADA, RECIBIDA, CANCELADA.
- Al confirmar una compra se actualizan stock y lotes.

## Devoluciones

- Estados: PENDIENTE, ACEPTADA, RECHAZADA.
- Solo se pueden registrar sobre ventas CONFIRMADA o ENTREGADA.
- Al aceptar, la mercadería reingresa a un lote activo y vigente.

## Bajas

- Todas las bajas son **lógicas** (\`activo: false\`). No hay borrado físico.
- Los listados muestran activos por defecto; usá \`incluirInactivos\` para ver los dados de baja.

## Roles

- ADMINISTRADOR: acceso completo, incluye categorías, usuarios, reportes, estadísticas e historial de precios.
- VENDEDOR: ventas, clientes y productos (lectura).
- ENCARGADO_STOCK: stock, lotes, compras y proveedores (lectura).
- ENCARGADO_DEVOLUCION: devoluciones y ventas (lectura).

## Formatos

- Los montos de la API llegan como string decimal; este MCP los devuelve como números.
- Las fechas de vencimiento son fechas sin hora (YYYY-MM-DD).
- Las fechas/horas de operaciones se muestran también en horario de Buenos Aires.
- Los filtros de texto ignoran mayúsculas y acentos.
`;

const ESQUEMA = `# Esquema de datos — Distribuidora

## Entidades principales

- **Categoria** (idCategoria, nombre, descripcion, activo)
- **Producto** (idProducto, idCategoria, codigoInterno, descripcion, unidadMedida,
  precioCosto, precioVenta, precioVentaMayorista, stockActual, stockMinimo, stockMaximo, activo)
- **Lote** (idLote, idProducto, numeroLote, cantidad, fechaVencimiento, activo)
- **Cliente** (idCliente, razonSocial, cuit, email, telefono, direccion, localidad, provincia,
  condicionIva, activo)
- **Proveedor** (idProveedor, razonSocial, cuit, email, telefono, direccion, condicionIva, activo)
- **Usuario** (idUsuario, username, nombre, apellido, email, telefono, rol, activo)
- **Venta** (idVenta, idCliente, idUsuario, numeroComprobante, fechaHora, tipoComprobante,
  subtotal, total, estado)
- **DetalleVenta** (idDetalle, idVenta, idProducto, cantidad, precioUnitarioHistorico, subtotalLinea)
- **DetalleVentaLote** (idDetalleVentaLote, idDetalleVenta, idLote, cantidad)
- **Compra** (idCompra, idProveedor, idUsuario, numeroComprobante, fechaHora, tipoComprobante,
  subtotal, total, estado)
- **DetalleCompra** (idDetalleCompra, idCompra, idProducto, cantidad, precioCostoHistorico,
  subtotalLinea, numeroLote, fechaVencimiento)
- **Devolucion** (idDevolucion, idVenta, idUsuario, idUsuarioRevision, fechaHora,
  fechaResolucion, motivo, estado, observaciones)
- **DetalleDevolucion** (idDetalleDevolucion, idDevolucion, idProducto, cantidad)
- **MovimientoStock** (idMovimiento, idProducto, idUsuario, idLote, fechaHora,
  tipoOperacion, cantidad, stockAnterior, stockNuevo, motivo, referenciaId)
- **HistorialPrecio** (idHistorial, idProducto, idUsuario, fechaHora, precios anterior/nuevo)

## Relaciones clave

- Producto pertenece a una Categoria.
- Lote pertenece a un Producto.
- Venta tiene un Cliente, un Usuario y varios DetalleVenta.
- Cada DetalleVenta puede tener asignaciones a lotes (DetalleVentaLote).
- Compra tiene un Proveedor, un Usuario y varios DetalleCompra.
- Devolucion pertenece a una Venta y tiene varios DetalleDevolucion.
- MovimientoStock referencia un Producto, opcionalmente un Lote y un Usuario.

## Endpoints de la API usados por el MCP

- \`GET /products\`, \`GET /products/:id\`
- \`GET /categories\`
- \`GET /lotes\`, \`GET /lotes/:id\`
- \`GET /stock/alertas/stock-minimo\`
- \`GET /stock/movimientos\`
- \`GET /sales\`, \`GET /sales/:id\`
- \`GET /purchases\`, \`GET /purchases/:id\`
- \`GET /returns\`, \`GET /returns/:id\`
- \`GET /clients\`, \`GET /clients/:id\`
- \`GET /providers\`, \`GET /providers/:id\`
- \`GET /users\`
- \`GET /reports/ventas\`, \`GET /reports/compras\`
- \`GET /reports/stock/minimo\`, \`GET /reports/stock/sin-stock\`, \`GET /reports/stock/movimientos\`
- \`GET /statistics/top-products\`, \`GET /statistics/billing\`, \`GET /statistics/top-clients\`
- \`GET /historial-precios\`
`;

export function registrarRecursos(server: McpServer): void {
  server.registerResource(
    "glosario",
    "distribuidora://glosario",
    {
      title: "Glosario y reglas de negocio",
      description:
        "Semántica de stock, vencimientos (RN-07/RN-15), estados de ventas/compras/devoluciones, bajas lógicas y roles.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "text/markdown", text: GLOSARIO }],
    }),
  );

  server.registerResource(
    "esquema",
    "distribuidora://esquema",
    {
      title: "Esquema de datos",
      description: "Entidades, relaciones y endpoints de la API que consume el MCP.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "text/markdown", text: ESQUEMA }],
    }),
  );
}
