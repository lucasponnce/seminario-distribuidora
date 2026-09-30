# AGENTS.md

## Regla principal
Antes de responder cualquier pregunta sobre requisitos, dominio, roles, reglas de negocio o decisiones del sistema (tanto si se trata de implementar como de opinar o corregir algo), **leé primero la documentación del proyecto**:

- **`docs/DOCUMENTACION DISTRIBUIDORA.md`** — versión en Markdown, es la fuente de lectura para los agentes.
- **`docs/DOCUMENTACION DISTRIBUIDORA.docx`** — archivo original entregado por el cliente (no se lee, solo respaldo).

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
| Lote | `cantidad > 0` **y** no vencido | `No se puede dar de baja: el lote todavía tiene N unidad(es) vigente(s) en depósito.` |
| Usuario | es el usuario autenticado | `No podés desactivar tu propio usuario.` |
| Usuario | es el último `ADMINISTRADOR` activo | `No se puede desactivar: es el último administrador activo del sistema.` |
| Cliente | — | baja directa |
| Proveedor | — | baja directa (ya lo bloquea la máquina de estados de Compra al confirmar, CU 31) |

Todas devuelven `ConflictException` (409); el frontend las muestra con `alert()`.
