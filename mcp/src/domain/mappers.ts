import {
  fechaBuenosAires,
  fechaHoraLegible,
  money,
  normalizarTexto,
  soloFecha,
  toNumber,
} from "./format.js";
import { calcularEstadoLote } from "./stock.js";
import type {
  AlertaStockMinimo,
  Categoria,
  Cliente,
  Compra,
  Devolucion,
  HistorialPrecio,
  Lote,
  MovimientoStock,
  Producto,
  Proveedor,
  Usuario,
  Venta,
} from "./types.js";

export function mapearProducto(producto: Producto) {
  const stockDisponible = producto.stockDisponible ?? 0;
  const stockMinimo = producto.stockMinimo ?? 0;
  return {
    idProducto: producto.idProducto,
    codigoInterno: producto.codigoInterno,
    descripcion: producto.descripcion,
    unidadMedida: producto.unidadMedida,
    idCategoria: producto.idCategoria,
    categoria: producto.categoria?.nombre ?? null,
    precioCosto: money(producto.precioCosto),
    precioVenta: money(producto.precioVenta),
    precioVentaMayorista: money(producto.precioVentaMayorista),
    stockActual: producto.stockActual,
    stockDisponible,
    stockMinimo,
    stockMaximo: producto.stockMaximo,
    faltante: Math.max(0, stockMinimo - stockDisponible),
    bajoMinimo: stockDisponible <= stockMinimo,
    sinStock: stockDisponible === 0,
    activo: producto.activo,
    fechaUltimaActualizacion: producto.fechaUltimaActualizacion,
  };
}

export function mapearLote(lote: Lote, diasPorVencer = 7) {
  const calculado = calcularEstadoLote(lote, diasPorVencer);
  return {
    idLote: lote.idLote,
    idProducto: lote.idProducto,
    numeroLote: lote.numeroLote,
    cantidad: lote.cantidad,
    fechaVencimiento: soloFecha(lote.fechaVencimiento),
    diasParaVencer: calculado.diasParaVencer,
    estado: calculado.estado,
    vencido: calculado.vencido,
    activo: lote.activo,
    producto: lote.producto
      ? {
          idProducto: lote.producto.idProducto,
          codigoInterno: lote.producto.codigoInterno,
          descripcion: lote.producto.descripcion,
        }
      : { idProducto: lote.idProducto },
  };
}

function mapearLineaVenta(detalle: NonNullable<Venta["detalles"]>[number]) {
  return {
    idDetalle: detalle.idDetalle,
    idProducto: detalle.idProducto,
    codigoInterno: detalle.producto?.codigoInterno ?? null,
    descripcion: detalle.producto?.descripcion ?? null,
    cantidad: detalle.cantidad,
    precioUnitario: money(detalle.precioUnitarioHistorico),
    subtotal: money(detalle.subtotalLinea),
    lotes:
      detalle.detallesVentaLote?.map((asignacion) => ({
        idLote: asignacion.idLote,
        numeroLote: asignacion.lote?.numeroLote ?? null,
        cantidad: asignacion.cantidad,
        fechaVencimiento: asignacion.lote
          ? soloFecha(asignacion.lote.fechaVencimiento)
          : null,
      })) ?? [],
  };
}

export function mapearVenta(venta: Venta) {
  const detalles = venta.detalles?.map(mapearLineaVenta) ?? [];
  return {
    idVenta: venta.idVenta,
    numeroComprobante: venta.numeroComprobante,
    fechaHora: venta.fechaHora,
    fecha: fechaBuenosAires(venta.fechaHora),
    fechaHoraLegible: fechaHoraLegible(venta.fechaHora),
    tipoComprobante: venta.tipoComprobante,
    estado: venta.estado,
    subtotal: money(venta.subtotal),
    total: money(venta.total),
    cliente: venta.cliente
      ? {
          idCliente: venta.cliente.idCliente,
          razonSocial: venta.cliente.razonSocial,
          cuit: venta.cliente.cuit,
        }
      : { idCliente: venta.idCliente },
    usuario: venta.usuario
      ? {
          idUsuario: venta.usuario.idUsuario,
          username: venta.usuario.username,
          nombre: venta.usuario.nombre,
          apellido: venta.usuario.apellido,
          rol: venta.usuario.rol,
        }
      : { idUsuario: venta.idUsuario },
    cantidadUnidades: detalles.reduce((total, linea) => total + linea.cantidad, 0),
    detalles,
  };
}

export function mapearVentaResumen(venta: Venta) {
  const { detalles: _detalles, ...resumen } = mapearVenta(venta);
  return resumen;
}

function mapearLineaCompra(detalle: NonNullable<Compra["detalles"]>[number]) {
  return {
    idDetalleCompra: detalle.idDetalleCompra,
    idProducto: detalle.idProducto,
    codigoInterno: detalle.producto?.codigoInterno ?? null,
    descripcion: detalle.producto?.descripcion ?? null,
    cantidad: detalle.cantidad,
    precioCosto: money(detalle.precioCostoHistorico),
    subtotal: money(detalle.subtotalLinea),
    numeroLote: detalle.numeroLote,
    fechaVencimiento: detalle.fechaVencimiento ? soloFecha(detalle.fechaVencimiento) : null,
  };
}

export function mapearCompra(compra: Compra) {
  const detalles = compra.detalles?.map(mapearLineaCompra) ?? [];
  return {
    idCompra: compra.idCompra,
    numeroComprobante: compra.numeroComprobante,
    fechaHora: compra.fechaHora,
    fecha: fechaBuenosAires(compra.fechaHora),
    fechaHoraLegible: fechaHoraLegible(compra.fechaHora),
    tipoComprobante: compra.tipoComprobante,
    estado: compra.estado,
    subtotal: money(compra.subtotal),
    total: money(compra.total),
    proveedor: compra.proveedor
      ? {
          idProveedor: compra.proveedor.idProveedor,
          razonSocial: compra.proveedor.razonSocial,
          cuit: compra.proveedor.cuit,
        }
      : { idProveedor: compra.idProveedor },
    usuario: compra.usuario
      ? {
          idUsuario: compra.usuario.idUsuario,
          username: compra.usuario.username,
          nombre: compra.usuario.nombre,
          apellido: compra.usuario.apellido,
          rol: compra.usuario.rol,
        }
      : { idUsuario: compra.idUsuario },
    cantidadUnidades: detalles.reduce((total, linea) => total + linea.cantidad, 0),
    detalles,
  };
}

export function mapearCompraResumen(compra: Compra) {
  const { detalles: _detalles, ...resumen } = mapearCompra(compra);
  return resumen;
}

export function mapearDevolucion(devolucion: Devolucion) {
  return {
    idDevolucion: devolucion.idDevolucion,
    idVenta: devolucion.idVenta,
    fechaHora: devolucion.fechaHora,
    fecha: fechaBuenosAires(devolucion.fechaHora),
    fechaResolucion: devolucion.fechaResolucion,
    estado: devolucion.estado,
    motivo: devolucion.motivo,
    observaciones: devolucion.observaciones,
    venta: devolucion.venta
      ? {
          idVenta: devolucion.venta.idVenta,
          numeroComprobante: devolucion.venta.numeroComprobante,
          estado: devolucion.venta.estado,
          fecha: fechaBuenosAires(devolucion.venta.fechaHora),
          total: money(devolucion.venta.total),
          cliente: devolucion.venta.cliente
            ? {
                idCliente: devolucion.venta.cliente.idCliente,
                razonSocial: devolucion.venta.cliente.razonSocial,
                cuit: devolucion.venta.cliente.cuit,
              }
            : null,
        }
      : { idVenta: devolucion.idVenta },
    usuarioRegistra: devolucion.usuarioRegistra
      ? {
          idUsuario: devolucion.usuarioRegistra.idUsuario,
          username: devolucion.usuarioRegistra.username,
          nombre: devolucion.usuarioRegistra.nombre,
          apellido: devolucion.usuarioRegistra.apellido,
          rol: devolucion.usuarioRegistra.rol,
        }
      : { idUsuario: devolucion.idUsuario },
    usuarioRevisa: devolucion.usuarioRevisa
      ? {
          idUsuario: devolucion.usuarioRevisa.idUsuario,
          username: devolucion.usuarioRevisa.username,
          nombre: devolucion.usuarioRevisa.nombre,
          apellido: devolucion.usuarioRevisa.apellido,
          rol: devolucion.usuarioRevisa.rol,
        }
      : null,
    cantidadUnidades:
      devolucion.detalles?.reduce((total, detalle) => total + detalle.cantidad, 0) ?? 0,
    detalles:
      devolucion.detalles?.map((detalle) => ({
        idProducto: detalle.idProducto,
        codigoInterno: detalle.producto?.codigoInterno ?? null,
        descripcion: detalle.producto?.descripcion ?? null,
        cantidad: detalle.cantidad,
      })) ?? [],
  };
}

export function mapearDevolucionResumen(devolucion: Devolucion) {
  const { detalles: _detalles, ...resumen } = mapearDevolucion(devolucion);
  return resumen;
}

export function mapearMovimiento(movimiento: MovimientoStock) {
  return {
    idMovimiento: movimiento.idMovimiento,
    fechaHora: movimiento.fechaHora,
    fecha: fechaBuenosAires(movimiento.fechaHora),
    tipoOperacion: movimiento.tipoOperacion,
    cantidad: movimiento.cantidad,
    stockAnterior: movimiento.stockAnterior,
    stockNuevo: movimiento.stockNuevo,
    motivo: movimiento.motivo,
    referenciaId: movimiento.referenciaId,
    producto: movimiento.producto
      ? {
          idProducto: movimiento.producto.idProducto,
          codigoInterno: movimiento.producto.codigoInterno,
          descripcion: movimiento.producto.descripcion,
        }
      : { idProducto: movimiento.idProducto },
    lote: movimiento.lote
      ? {
          idLote: movimiento.lote.idLote,
          numeroLote: movimiento.lote.numeroLote,
          fechaVencimiento: soloFecha(movimiento.lote.fechaVencimiento),
        }
      : null,
    usuario: movimiento.usuario
      ? {
          idUsuario: movimiento.usuario.idUsuario,
          username: movimiento.usuario.username,
          nombre: movimiento.usuario.nombre,
          apellido: movimiento.usuario.apellido,
          rol: movimiento.usuario.rol,
        }
      : { idUsuario: movimiento.idUsuario },
  };
}

export function mapearHistorial(historial: HistorialPrecio) {
  return {
    idHistorial: historial.idHistorial,
    fechaHora: historial.fechaHora,
    fecha: fechaBuenosAires(historial.fechaHora),
    producto: historial.producto
      ? {
          idProducto: historial.producto.idProducto,
          codigoInterno: historial.producto.codigoInterno,
          descripcion: historial.producto.descripcion,
        }
      : { idProducto: historial.idProducto },
    usuario: historial.usuario
      ? {
          idUsuario: historial.usuario.idUsuario,
          username: historial.usuario.username,
          nombre: historial.usuario.nombre,
          apellido: historial.usuario.apellido,
          rol: historial.usuario.rol,
        }
      : { idUsuario: historial.idUsuario },
    precioCostoAnterior: historial.precioCostoAnterior === null ? null : money(historial.precioCostoAnterior),
    precioCostoNuevo: historial.precioCostoNuevo === null ? null : money(historial.precioCostoNuevo),
    precioVentaAnterior: historial.precioVentaAnterior === null ? null : money(historial.precioVentaAnterior),
    precioVentaNuevo: historial.precioVentaNuevo === null ? null : money(historial.precioVentaNuevo),
    precioMayoristaAnterior:
      historial.precioMayoristaAnterior === null ? null : money(historial.precioMayoristaAnterior),
    precioMayoristaNuevo:
      historial.precioMayoristaNuevo === null ? null : money(historial.precioMayoristaNuevo),
  };
}

export function mapearCategoria(categoria: Categoria) {
  return {
    idCategoria: categoria.idCategoria,
    nombre: categoria.nombre,
    descripcion: categoria.descripcion,
    activo: categoria.activo,
  };
}

export function mapearCliente(cliente: Cliente) {
  return {
    idCliente: cliente.idCliente,
    razonSocial: cliente.razonSocial,
    cuit: cliente.cuit,
    email: cliente.email,
    telefono: cliente.telefono,
    direccion: cliente.direccion,
    localidad: cliente.localidad,
    provincia: cliente.provincia,
    condicionIva: cliente.condicionIva,
    activo: cliente.activo,
    fechaAlta: cliente.fechaAlta,
  };
}

export function mapearProveedor(proveedor: Proveedor) {
  return {
    idProveedor: proveedor.idProveedor,
    razonSocial: proveedor.razonSocial,
    cuit: proveedor.cuit,
    email: proveedor.email,
    telefono: proveedor.telefono,
    direccion: proveedor.direccion,
    condicionIva: proveedor.condicionIva,
    activo: proveedor.activo,
    fechaAlta: proveedor.fechaAlta,
  };
}

export function mapearUsuario(usuario: Usuario) {
  return {
    idUsuario: usuario.idUsuario,
    username: usuario.username,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    email: usuario.email,
    telefono: usuario.telefono,
    rol: usuario.rol,
    activo: usuario.activo,
    fechaAlta: usuario.fechaAlta,
  };
}

export function mapearAlertaStock(alerta: AlertaStockMinimo) {
  return {
    total: alerta.total,
    sinStock: alerta.sinStock,
    items: alerta.items.map(mapearProducto),
  };
}

/** Resumen de texto para búsquedas de lotes y productos. */
export function textoProducto(producto: Pick<Producto, "codigoInterno" | "descripcion">): string {
  return normalizarTexto(`${producto.codigoInterno} ${producto.descripcion ?? ""}`);
}

export function totalUnidades(detalles: Array<{ cantidad: number }> | undefined): number {
  return detalles?.reduce((total, detalle) => total + toNumber(detalle.cantidad), 0) ?? 0;
}
