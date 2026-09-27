-- AlterTable
-- Nullable a propósito: el seed inserta DetalleCompra con una lista explícita de
-- columnas y no menciona estas, así que quedan en NULL sin romper la carga.
ALTER TABLE "DetalleCompra" ADD COLUMN     "numero_lote" VARCHAR(50),
ADD COLUMN     "fecha_vencimiento" DATE;
