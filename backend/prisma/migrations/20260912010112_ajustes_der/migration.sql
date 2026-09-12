-- AlterTable
ALTER TABLE "Producto" ALTER COLUMN "descripcion" DROP NOT NULL;

-- AlterTable
ALTER TABLE "DetalleVenta" DROP COLUMN "descuento_porcentaje";

-- AlterTable
ALTER TABLE "Venta" DROP COLUMN "descuento_porcentaje";

-- CreateIndex
CREATE UNIQUE INDEX "Lote_id_producto_numero_lote_key" ON "Lote"("id_producto", "numero_lote");