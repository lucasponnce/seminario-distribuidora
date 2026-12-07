import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ReturnsService } from './returns.service';

const usuario = { idUsuario: 1 } as any;

// Venta con 1 producto (id 10) vendido en cantidad 10, y devoluciones previas opcionales.
const ventaBase = (devoluciones: any[] = [], estado = 'CONFIRMADA') => ({
  idVenta: 1,
  estado,
  detalles: [{ idProducto: 10, cantidad: 10, producto: { descripcion: 'Cerveza', codigoInterno: 'CER-1' } }],
  devoluciones,
});

const crearServicio = (venta: any) => {
  const tx = {
    venta: { findUnique: jest.fn().mockResolvedValue(venta) },
    devolucion: { create: jest.fn().mockResolvedValue({ idDevolucion: 1 }) },
  };
  const prisma = { $transaction: jest.fn((cb) => cb(tx)) };
  return { service: new ReturnsService(prisma as any), tx };
};

const dtoCon = (detalles: any[], motivo = ' defectuoso ') => ({ idVenta: 1, motivo, detalles }) as any;

describe('ReturnsService.create - cantidad a devolver', () => {
  // Valores límite: disponible = vendida (10) - devuelta (0) = 10
  it('devolver 11 de 10 vendidos (justo arriba del límite) da error', async () => {
    const { service } = crearServicio(ventaBase()); // Arrange

    const promesa = service.create(dtoCon([{ idProducto: 10, cantidad: 11 }]), usuario); // Act

    await expect(promesa).rejects.toThrow(ConflictException); // Assert
  });

  it('devolver 10 de 10 vendidos (en el borde) es válido', async () => {
    const { service, tx } = crearServicio(ventaBase());

    await service.create(dtoCon([{ idProducto: 10, cantidad: 10 }]), usuario);

    expect(tx.devolucion.create).toHaveBeenCalledTimes(1);
  });

  it('devolver 9 de 10 vendidos (justo abajo del límite) es válido', async () => {
    const { service, tx } = crearServicio(ventaBase());

    await service.create(dtoCon([{ idProducto: 10, cantidad: 9 }]), usuario);

    expect(tx.devolucion.create).toHaveBeenCalledTimes(1);
  });

  it('el mensaje de error informa la cantidad disponible', async () => {
    const { service } = crearServicio(ventaBase());

    await expect(service.create(dtoCon([{ idProducto: 10, cantidad: 11 }]), usuario)).rejects.toThrow(/disponible 10/);
  });

  // Devoluciones previas: pendientes/aceptadas descuentan; rechazadas no
  it('descuenta devoluciones previas PENDIENTES: 6 ya devueltas, pedir 5 da error', async () => {
    const previas = [{ idDevolucion: 7, estado: 'PENDIENTE', detalles: [{ idProducto: 10, cantidad: 6 }] }];
    const { service } = crearServicio(ventaBase(previas));

    await expect(service.create(dtoCon([{ idProducto: 10, cantidad: 5 }]), usuario)).rejects.toThrow(ConflictException);
  });

  it('con 6 ya devueltas, pedir 4 (justo el borde) es válido', async () => {
    const previas = [{ idDevolucion: 7, estado: 'ACEPTADA', detalles: [{ idProducto: 10, cantidad: 6 }] }];
    const { service, tx } = crearServicio(ventaBase(previas));

    await service.create(dtoCon([{ idProducto: 10, cantidad: 4 }]), usuario);

    expect(tx.devolucion.create).toHaveBeenCalledTimes(1);
  });

  it('las devoluciones RECHAZADAS no descuentan disponibilidad', async () => {
    const previas = [{ idDevolucion: 7, estado: 'RECHAZADA', detalles: [{ idProducto: 10, cantidad: 10 }] }];
    const { service, tx } = crearServicio(ventaBase(previas));

    await service.create(dtoCon([{ idProducto: 10, cantidad: 10 }]), usuario);

    expect(tx.devolucion.create).toHaveBeenCalledTimes(1);
  });
});

describe('ReturnsService.create - otras particiones inválidas', () => {
  it('producto repetido en el mismo pedido da BadRequest', async () => {
    const { service } = crearServicio(ventaBase());

    const promesa = service.create(
      dtoCon([{ idProducto: 10, cantidad: 1 }, { idProducto: 10, cantidad: 1 }]),
      usuario,
    );

    await expect(promesa).rejects.toThrow(BadRequestException);
  });

  it('producto que no pertenece a la venta da Conflict', async () => {
    const { service } = crearServicio(ventaBase());

    await expect(service.create(dtoCon([{ idProducto: 99, cantidad: 1 }]), usuario)).rejects.toThrow(ConflictException);
  });

  it('venta inexistente da NotFound', async () => {
    const { service } = crearServicio(null);

    await expect(service.create(dtoCon([{ idProducto: 10, cantidad: 1 }]), usuario)).rejects.toThrow(NotFoundException);
  });

  it.each([['PENDIENTE'], ['CANCELADA']])('venta en estado %s no admite devoluciones', async (estado) => {
    const { service } = crearServicio(ventaBase([], estado));

    await expect(service.create(dtoCon([{ idProducto: 10, cantidad: 1 }]), usuario)).rejects.toThrow(ConflictException);
  });

  it.each([['CONFIRMADA'], ['ENTREGADA']])('venta en estado %s sí admite devoluciones', async (estado) => {
    const { service, tx } = crearServicio(ventaBase([], estado));

    await service.create(dtoCon([{ idProducto: 10, cantidad: 1 }]), usuario);

    expect(tx.devolucion.create).toHaveBeenCalledTimes(1);
  });

  it('guarda el motivo sin espacios sobrantes', async () => {
    const { service, tx } = crearServicio(ventaBase());

    await service.create(dtoCon([{ idProducto: 10, cantidad: 1 }], '  roto  '), usuario);

    expect(tx.devolucion.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ motivo: 'roto' }) }),
    );
  });
});

describe('ReturnsService.revisar - devolución rechazada', () => {
  const crearServicioRevision = () => {
    const devolucion = {
      idDevolucion: 5,
      idVenta: 1,
      estado: 'PENDIENTE',
      detalles: [{ idProducto: 10, cantidad: 3, idLote: null, producto: { idProducto: 10, stockActual: 20 } }],
    };
    const tx = {
      devolucion: {
        findUnique: jest.fn().mockResolvedValue(devolucion),
        update: jest.fn().mockResolvedValue({}),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ ...devolucion, estado: 'RECHAZADA' }),
      },
      movimientoStock: { createMany: jest.fn(), create: jest.fn() },
      lote: { findFirst: jest.fn(), update: jest.fn() },
      producto: { update: jest.fn() },
    };
    const prisma = { $transaction: jest.fn((cb) => cb(tx)) };
    return { service: new ReturnsService(prisma as any), tx };
  };

  // RF-35 / RN-08: rechazada no modifica stock y sólo registra el resultado.
  it('guarda el resultado y no toca stock ni crea movimientos', async () => {
    const { service, tx } = crearServicioRevision();

    await service.revisar(5, { estado: 'RECHAZADA', observaciones: 'No corresponde' } as any, usuario);

    expect(tx.devolucion.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ estado: 'RECHAZADA', observaciones: 'No corresponde' }),
      }),
    );
    expect(tx.movimientoStock.createMany).not.toHaveBeenCalled();
    expect(tx.movimientoStock.create).not.toHaveBeenCalled();
    expect(tx.lote.update).not.toHaveBeenCalled();
    expect(tx.producto.update).not.toHaveBeenCalled();
  });

  it('exige observaciones al rechazar y no actualiza la devolución', async () => {
    const { service, tx } = crearServicioRevision();

    await expect(service.revisar(5, { estado: 'RECHAZADA' } as any, usuario)).rejects.toThrow(BadRequestException);
    expect(tx.devolucion.update).not.toHaveBeenCalled();
  });
});
