#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

try {
  require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
} catch {
  // dotenv ausente o sin archivo: se usa DATABASE_URL del entorno
}

const SEED_FILE = path.join(__dirname, 'seed.sql');

/**
 * El Excel del cliente tiene datos que contradicen las reglas de negocio.
 * Acá se deja consistente sin tocar seed.sql, que queda con el dato crudo
 * para comparar. Corre dentro de la misma transacción de la carga.
 *
 * Los descuentos del Excel no se conservan: no hay columna para guardarlos y
 * los descuentos no están en el alcance del sistema.
 */
function normalizarReglasDeNegocio(client) {
  return client.query(`
    -- RN-11 / RFQ-23: los egresos por Venta venían etiquetados como AJUSTE.
    -- Los ajustes de verdad no llevan referencia; las ventas sí.
    UPDATE "MovimientoStock"
       SET tipo_operacion = 'VENTA'
     WHERE tipo_operacion = 'AJUSTE'
       AND motivo LIKE 'Egreso por Venta #%'
       AND EXISTS (SELECT 1 FROM "Venta" v
                    WHERE v.id_venta = "MovimientoStock".referencia_id);

    -- RF-32 / RN-11: los reingresos por devolución venían etiquetados como COMPRA.
    -- El Excel no trae el lote, por eso estos movimientos históricos quedan sin id_lote.
    UPDATE "MovimientoStock"
       SET tipo_operacion = 'DEVOLUCION'
     WHERE tipo_operacion = 'COMPRA'
       AND motivo LIKE 'Reingreso por Devolución #%'
       AND EXISTS (SELECT 1 FROM "Devolucion" d
                     WHERE d.id_devolucion = "MovimientoStock".referencia_id);

    -- RN-09: el stock actual es la suma de las cantidades de los lotes activos.
    -- La diferencia entre el stock que trae el Excel y el que dicen los lotes se
    -- registra como un ajuste, con motivo (RN-05) y sin referencia (RN-11). Así la
    -- cadena de movimientos sigue cuadrando con el stock (RN-06) y queda auditing
    -- de por qué cambió cada cantidad. Va antes del UPDATE porque lee el valor viejo.
    INSERT INTO "MovimientoStock"
      (id_producto, id_usuario, fecha_hora, tipo_operacion, cantidad,
       stock_anterior, stock_nuevo, motivo, referencia_id)
    SELECT p.id_producto, u.id_usuario, now(), 'AJUSTE',
           t.total - p.stock_actual, p.stock_actual, t.total,
           'Regularización de stock según el detalle de lotes', NULL
      FROM "Producto" p
      JOIN (SELECT id_producto, SUM(cantidad) AS total
              FROM "Lote" WHERE activo GROUP BY id_producto) t
        ON t.id_producto = p.id_producto
      CROSS JOIN (SELECT id_usuario FROM "Usuario"
                   WHERE rol = 'ENCARGADO_STOCK' AND activo
                   ORDER BY id_usuario LIMIT 1) u
     WHERE p.stock_actual <> t.total;

    -- RN-09: recién ahora se puede llevar el stock al total de los lotes.
    -- Solo productos que ya tienen lotes: si el Excel viniera sin esa hoja, no
    -- se pone en cero un producto que sí tiene mercadería.
    UPDATE "Producto" p
       SET stock_actual = t.total
      FROM (SELECT id_producto, SUM(cantidad) AS total
              FROM "Lote" WHERE activo GROUP BY id_producto) t
     WHERE p.id_producto = t.id_producto;

    -- RFQ-14: la línea es cantidad x precio, y el total es el subtotal.
    UPDATE "DetalleVenta"
       SET subtotal_linea = round(cantidad * precio_unitario_historico, 2);

    UPDATE "Venta" v
       SET subtotal = t.total, total = t.total
      FROM (SELECT id_venta, SUM(subtotal_linea) AS total
              FROM "DetalleVenta" GROUP BY id_venta) t
     WHERE v.id_venta = t.id_venta;

    -- Ajuste dinámico de fechas para analíticas y demo en tiempo real:
    -- Distribuye las últimas 150 ventas en los últimos 28 días respecto a NOW(),
    -- para que los filtros de '7 días', '30 días' y 'Este mes' tengan datos vivos.
    UPDATE "Venta"
       SET fecha_hora = NOW() - ((1000 - id_venta) * interval '4.5 hours')
     WHERE id_venta >= 851;

    UPDATE "MovimientoStock" m
       SET fecha_hora = v.fecha_hora
      FROM "Venta" v
     WHERE m.tipo_operacion = 'VENTA'
       AND m.referencia_id = v.id_venta
       AND v.id_venta >= 851;
  `);
}

function run() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('ERROR: DATABASE_URL no definido. Agregalo en .env o como variable de entorno.');
    process.exit(1);
  }

  const sql = fs.readFileSync(SEED_FILE, 'utf8');
  const pool = new Pool({ connectionString: url });

  pool
    .connect()
    .then(async (client) => {
      const t0 = Date.now();
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await normalizarReglasDeNegocio(client);
        const result = await client.query(
          `SELECT 'Categoria' AS tabla, count(*) AS filas FROM "Categoria"
           UNION ALL SELECT 'Producto', count(*) FROM "Producto"
           UNION ALL SELECT 'Proveedor', count(*) FROM "Proveedor"
           UNION ALL SELECT 'Cliente', count(*) FROM "Cliente"
           UNION ALL SELECT 'Usuario', count(*) FROM "Usuario"
           UNION ALL SELECT 'Lote', count(*) FROM "Lote"
           UNION ALL SELECT 'Compra', count(*) FROM "Compra"
           UNION ALL SELECT 'DetalleCompra', count(*) FROM "DetalleCompra"
           UNION ALL SELECT 'Venta', count(*) FROM "Venta"
           UNION ALL SELECT 'DetalleVenta', count(*) FROM "DetalleVenta"
           UNION ALL SELECT 'DetalleVentaLote', count(*) FROM "DetalleVentaLote"
           UNION ALL SELECT 'Devolucion', count(*) FROM "Devolucion"
           UNION ALL SELECT 'DetalleDevolucion', count(*) FROM "DetalleDevolucion"
           UNION ALL SELECT 'MovimientoStock', count(*) FROM "MovimientoStock"
           UNION ALL SELECT 'HistorialPrecio', count(*) FROM "HistorialPrecio"`
        );
        await client.query('COMMIT');
        console.log(`Seed OK en ${Date.now() - t0}ms`);
        for (const row of result.rows) {
          console.log(`  ${row.tabla.padEnd(18)} ${String(row.filas).padStart(5)}`);
        }
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
        await pool.end();
      }
    })
    .catch((err) => {
      console.error('ERROR cargando seed.sql:');
      console.error(err.message || err);
      process.exit(1);
    });
}

run();