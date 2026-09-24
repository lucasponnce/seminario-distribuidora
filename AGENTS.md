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
- **Encargado de Stock**: gestión completa (crear, editar, desactivar/reactivar, eliminar).
- **Administrador**: solo lectura (ve la lista, sin botones de alta/edición/borrado).

## Convenciones de borrado
- `Eliminar` en el frontend = **borrado real** con protección de integridad: el backend usa `prisma.<entidad>.delete()`; si el registro tiene referencias (ventas/compras/movimientos/etc.) lanza `ConflictException` (409) y el frontend muestra el mensaje con `alert()`.
- Desactivar/reactivar (toggle) = **baja lógica** (`activo: false`). Los inactivos se muestran en gris al fondo de la lista.