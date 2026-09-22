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