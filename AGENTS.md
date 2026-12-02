# AGENTS.md

## Regla principal
Antes de responder cualquier pregunta sobre requisitos, dominio, roles, reglas de negocio o decisiones del sistema (tanto si se trata de implementar como de opinar o corregir algo), **leé primero la documentación del proyecto**:

- **`docs/Producto SW - Distribuidora.pdf`** — documentación del producto (fuente de lectura para los agentes).

## Contexto del proyecto
Sistema web para una distribuidora mayorista de bebidas. Monorepo con dos carpetas:

- `backend/` — NestJS + Prisma (PostgreSQL), módulos por entidad (`categories`, `products`, `clients`, `providers`, `users`, `lotes`, etc.).
- `frontend/` — Angular 17+ con standalone components.
- `docker-compose.yml` levanta frontend, backend y base de datos.

## Comandos útiles
- Build frontend: `npx ng build` (desde `frontend/`)
- Reiniciar servicios: `docker compose restart frontend backend`
- El backend recarga el seed en cada arranque (TRUNCATE + carga de datos de prueba).

## Credenciales de prueba (seed)
La contraseña de cada usuario del seed es **`<Username>123!`** con la primera letra del username en mayúscula (ej.: `admin` → `Admin123!`, `lponce` → `Lponce123!`). Usuarios relevantes por rol:

- **Administrador**: `admin` (id 1), `nzappa` (2), `eferreyra` (15)
- **Encargado de Stock**: `lponce` (3), `dnavarro` (10), `mcastillo` (11), `fsuarez` (12)
- **Vendedor**: `pcoria` (4), `mrossi` (5), `vgimenez` (6), `gbenitez` (7), `caguirre` (8), `jmoreno` (9)
- **Encargado de Devolución**: `atoledo` (13), `rvelez` (14)

## Permisos de Lotes
- **Encargado de Stock**: gestión completa (crear, editar, desactivar/reactivar).
- **Administrador**: solo lectura (ve la lista, sin botones de alta/edición).

## Baja de registros: siempre lógica
**No existe borrado físico en el sistema.** Las 6 entidades con `activo` (`Usuario`, `Cliente`, `Proveedor`, `Categoria`, `Producto`, `Lote`) se dan de baja con `PATCH /<entidad>/:id` usando `{ activo: false }`. No hay endpoints `@Delete` ni `prisma.<entidad>.delete()`.

- El toggle del frontend (icono `toggle_on`/`toggle_off`) es la única acción de baja. Reactiva es lo inverso: `{ activo: true }`.
- Los inactivos se muestran en gris al fondo de la lista, con filtro Activos/Inactivos/Todos.
- Los selectores operativos (formularios de Compra, Producto, Lote) filtran por `activo` y solo ofrecen activos.

### Guardas de baja (solo al pasar de activo a inactivo)
La verificación vive en el `update()` de cada servicio y **solo se dispara cuando `dto.activo === false` y el registro estaba en `activo: true`**. Editar cualquier otro campo — incluso de un producto con stock — no dispara el bloqueo.

| Entidad | Bloquea la baja si | Mensaje |
|---|---|---|
| Producto | `stockActual > 0` | `No se puede dar de baja: el producto aún tiene N unidades en depósito...` |
| Categoria | tiene ≥1 producto con `activo: true` | `No se puede dar de baja: la categoría tiene N producto(s) activo(s) asociado(s).` |
| Lote | `cantidad > 0` (sin importar si está vencido) | `No se puede dar de baja: el lote todavía tiene N unidad(es) en depósito.` |
| Usuario | es el usuario autenticado | `No podés desactivar tu propio usuario.` |
| Usuario | es el último `ADMINISTRADOR` activo | `No se puede desactivar: es el último administrador activo del sistema.` |
| Cliente | — | baja directa |
| Proveedor | — | baja directa (ya lo bloquea la máquina de estados de Compra al confirmar, CU 31) |

Todas devuelven `ConflictException` (409); el frontend las muestra con `alert()`.

## Lotes: cantidad inicial
Un lote se crea **sin cantidad** (`cantidad = 0` por default en el schema). El stock del lote se gestiona exclusivamente mediante ajustes de stock. Por eso `CreateLoteDto`/`CreateLotePayload` ya no incluyen `cantidad`, y el formulario de alta de lote no la solicita.

## Lotes: edición
Al editar un lote solo se pueden cambiar el número y la fecha de vencimiento (CU-34). `UpdateLoteDto` no incluye `idProducto`; el producto queda fijo desde el alta para no romper `stockActual = suma de lotes activos` (RN-10).

## Stock total vs. disponible
- `Producto.stockActual` es el **stock total** (incluye lotes vencidos).
- `stockDisponible` se calcula como la suma de lotes activos **no vencidos** (un lote que vence hoy ya cuenta como vencido, RN-07). Se expone en `GET /products` y `GET /products/:id`.
- Alertas de stock mínimo, notificaciones WhatsApp, mails, reportes de stock y la validación de venta usan `stockDisponible`. Las pantallas muestran disponible y total.

## Ajuste de stock por lote
`CreateAjusteStockDto`/`CreateAjusteStockPayload` requieren `idLote`. El servicio valida que el lote exista y pertenezca al producto; actualiza tanto `Producto.stockActual` como `Lote.cantidad`, y registra `idLote` en el `MovimientoStock`. El formulario de ajuste lista los lotes activos del producto seleccionado.

## Teléfono obligatorio para Encargado de Stock
El rol `ENCARGADO_STOCK` requiere teléfono (notificaciones WhatsApp). Validación en `CreateUserDto` (`@ValidateIf` + `@IsNotEmpty`) y en `UsersService` (alta y edición). El modelo `Usuario`/`CreateUsuarioPayload` incluye `telefono?: string | null`, y el formulario de usuario muestra el campo con validador dinámico según el rol.

## Roles y navegación
- Rutas y sidebar filtran por rol: categorías solo administrador; productos/inventario/clientes/proveedores según rol.
- Login redirige según rol: administrador→`/dashboard`, vendedor→`/ventas`, encargado_stock→`/inventario`, encargado_devolucion→`/devoluciones`.
- Productos y proveedores: solo el administrador puede crear/editar/desactivar; los demás roles solo lectura.
- Clientes: administrador y vendedor pueden crear y editar; solo el administrador puede darlos de baja o reactivarlos (CU-20).
- Ventas: el encargado de devolución puede consultarlas en modo lectura (`/ventas`) para asociar devoluciones (RF-21/CU-23).
- Cualquier usuario autenticado puede cambiar su propia contraseña desde el header (`PATCH /auth/change-password`).

## Dependencias backend
- `@nestjs/config` y `googleapis` (backups integrados con Google Drive).

## Documentación
- `docs/Producto SW - Distribuidora.pdf` — documentación del producto (fuente de lectura para los agentes).
