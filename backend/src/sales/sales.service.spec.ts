import { ConflictException } from '@nestjs/common';
import { SalesService } from './sales.service';

const usuario = { idUsuario: 1 } as any;

const futuro = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);

// ---------- create: subtotal y número de comprobante ----------
const crearParaCreate = (ultimoComprobante: string | null) => {
  const prisma = {
    venta: {
      findFirst: jest.fn().mockResolvedValue(ultimoComprobante ? { numeroComprobante: ultimoComprobante } : null),
      create: jest.fn().mockImplementation(({ data }) => Promise.resolve(data)),
    },
  };
  return { prisma, service: new SalesService(prisma as any) };
};

describe('SalesService.create', () => {
  it('calcula subtotal = suma de precio * cantidad de cada línea', async () => {
    const { service } = crearParaCreate(null); // Arrange
    const dto = {
      idCliente: 1,
      tipoComprobante: 'FACTURA_A',
      detalles: [
        { idProducto: 1, cantidad: 3, precioUnitario: 100.5 },
        { idProducto: 2, cantidad: 2, precioUnitario: 50 },
      ],
    } as any;

    const venta: any = await service.create(dto, usuario); // Act

    expect(venta.subtotal.toString()).toBe('401.5'); // Assert: 301.5 + 100
    expect(venta.total.toString()).toBe('401.5');
  });

  it('no pierde precisión con decimales (0.1 * 3 = 0.3)', async () => {
    const { service } = crearParaCreate(null);

    const venta: any = await service.create(
      { idCliente: 1, tipoComprobante: 'REMITO', detalles: [{ idProducto: 1, cantidad: 3, precioUnitario: 0.1 }] } as any,
      usuario,
    );

    expect(venta.subtotal.toString()).toBe('0.3');
  });

  // Partición: primera venta del tipo vs. venta con antecesora; un prefijo por tipo
  it.each([
    ['FACTURA_A', 'FCA-0001-00000001'],
    ['FACTURA_B', 'FCB-0001-00000001'],
    ['REMITO', 'RTO-0001-00000001'],
  ])('primer comprobante %s es %s', async (tipo, esperado) => {
    const { service } = crearParaCreate(null);

    const venta: any = await service.create(
      { idCliente: 1, tipoComprobante: tipo, detalles: [{ idProducto: 1, cantidad: 1, precioUnitario: 1 }] } as any,
      usuario,
    );

    expect(venta.numeroComprobante).toBe(esperado);
  });

  it('incrementa el último comprobante (…00000009 -> …00000010)', async () => {
    const { service } = crearParaCreate('FCA-0001-00000009');

    const venta: any = await service.create(
      { idCliente: 1, tipoComprobante: 'FACTURA_A', detalles: [{ idProducto: 1, cantidad: 1, precioUnitario: 1 }] } as any,
      usuario,
    );

    expect(venta.numeroComprobante).toBe('FCA-0001-00000010');
  });

  it('la venta nace sin estado forzado y asociada al usuario autenticado', async () => {
    const { service } = crearParaCreate(null);

    const venta: any = await service.create(
      { idCliente: 5, tipoComprobante: 'REMITO', detalles: [{ idProducto: 1, cantidad: 1, precioUnitario: 1 }] } as any,
      { idUsuario: 42 } as any,
    );

    expect(venta.idUsuario).toBe(42);
    expect(venta.idCliente).toBe(5);
  });
});

// ---------- confirmar: stock disponible (valores límite) ----------
const crearParaConfirmar = (opts: {
  estado?: string;
  clienteActivo?: boolean;
  cantidadVendida: number;
  stockActual: number;
  productoActivo?: boolean;
  lotes?: { idLote: number; cantidad: number }[];
}) => {
  const venta = {
    idVenta: 1,
    estado: opts.estado ?? 'PENDIENTE',
    cliente: { activo: opts.clienteActivo ?? true },
    detalles: [{ idDetalle: 1, idProducto: 10, cantidad: opts.cantidadVendida }],
  };
  const tx = {
    venta: {
      findUnique: jest.fn().mockResolvedValue(venta),
      update: jest.fn().mockResolvedValue({ estado: 'CONFIRMADA' }),
    },
    producto: {
      findUnique: jest.fn().mockResolvedValue({
        idProducto: 10,
        descripcion: 'Cerveza',
        activo: opts.productoActivo ?? true,
        stockActual: opts.stockActual,
      }),
      update: jest.fn().mockResolvedValue({}),
    },
    lote: {
      findMany: jest.fn().mockResolvedValue(opts.lotes ?? [{ idLote: 1, cantidad: opts.stockActual }]),
      update: jest.fn().mockResolvedValue({}),
    },
    detalleVentaLote: { create: jest.fn().mockResolvedValue({}) },
    movimientoStock: { create: jest.fn().mockResolvedValue({}) },
  };
  const prisma = { $transaction: jest.fn((cb) => cb(tx)) };
  return { service: new SalesService(prisma as any), tx };
};

describe('SalesService.confirmar - stock', () => {
  it('stock 10, vender 11 (justo arriba del límite) da error', async () => {
    const { service } = crearParaConfirmar({ cantidadVendida: 11, stockActual: 10 });

    await expect(service.confirmar(1, usuario)).rejects.toThrow(ConflictException);
  });

  it('stock 10, vender 10 (en el borde) confirma y deja el stock en 0', async () => {
    const { service, tx } = crearParaConfirmar({ cantidadVendida: 10, stockActual: 10 });

    await service.confirmar(1, usuario);

    expect(tx.producto.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ stockActual: { decrement: 10 } }) }),
    );
    expect(tx.venta.update).toHaveBeenCalledWith(expect.objectContaining({ data: { estado: 'CONFIRMADA' } }));
  });

  it('stock 10, vender 9 (justo abajo del límite) confirma', async () => {
    const { service, tx } = crearParaConfirmar({ cantidadVendida: 9, stockActual: 10 });

    await service.confirmar(1, usuario);

    expect(tx.venta.update).toHaveBeenCalledTimes(1);
  });

  it('producto inactivo impide confirmar aunque haya stock', async () => {
    const { service } = crearParaConfirmar({ cantidadVendida: 1, stockActual: 10, productoActivo: false });

    await expect(service.confirmar(1, usuario)).rejects.toThrow(ConflictException);
  });

  it('stock total alcanza pero los lotes vigentes no: error y no se confirma', async () => {
    const { service, tx } = crearParaConfirmar({
      cantidadVendida: 10,
      stockActual: 10,
      lotes: [{ idLote: 1, cantidad: 4 }], // lotes vencidos no vienen en la consulta
    });

    await expect(service.confirmar(1, usuario)).rejects.toThrow(/lotes vigentes/);
    expect(tx.venta.update).not.toHaveBeenCalled();
  });

  // FEFO: descuenta primero del lote que vence antes (viene ordenado por la consulta)
  it('reparte la venta entre lotes en orden FEFO', async () => {
    const { service, tx } = crearParaConfirmar({
      cantidadVendida: 7,
      stockActual: 10,
      lotes: [
        { idLote: 1, cantidad: 5 },
        { idLote: 2, cantidad: 5 },
      ],
    });

    await service.confirmar(1, usuario);

    expect(tx.detalleVentaLote.create).toHaveBeenNthCalledWith(1, { data: { idDetalleVenta: 1, idLote: 1, cantidad: 5 } });
    expect(tx.detalleVentaLote.create).toHaveBeenNthCalledWith(2, { data: { idDetalleVenta: 1, idLote: 2, cantidad: 2 } });
  });

  it('registra movimientos de stock encadenados (stockAnterior -> stockNuevo)', async () => {
    const { service, tx } = crearParaConfirmar({
      cantidadVendida: 7,
      stockActual: 10,
      lotes: [
        { idLote: 1, cantidad: 5 },
        { idLote: 2, cantidad: 5 },
      ],
    });

    await service.confirmar(1, usuario);

    const movs = tx.movimientoStock.create.mock.calls.map(([a]: any) => a.data);
    expect(movs[0]).toMatchObject({ stockAnterior: 10, stockNuevo: 5, cantidad: -5 });
    expect(movs[1]).toMatchObject({ stockAnterior: 5, stockNuevo: 3, cantidad: -2 });
  });

  // Máquina de estados
  it.each([['CONFIRMADA'], ['CANCELADA'], ['ENTREGADA']])('venta en estado %s no se puede confirmar', async (estado) => {
    const { service } = crearParaConfirmar({ estado, cantidadVendida: 1, stockActual: 10 });

    await expect(service.confirmar(1, usuario)).rejects.toThrow(ConflictException);
  });

  it('cliente inactivo impide confirmar', async () => {
    const { service } = crearParaConfirmar({ clienteActivo: false, cantidadVendida: 1, stockActual: 10 });

    await expect(service.confirmar(1, usuario)).rejects.toThrow(/inactivo/);
  });
});

// ---------- cancelar / entregar: transiciones de estado ----------
describe('SalesService.cancelar / entregar', () => {
  const crear = (estado: string | null) => {
    const prisma = {
      venta: {
        findUnique: jest.fn().mockResolvedValue(estado ? { idVenta: 1, estado } : null),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    return { prisma, service: new SalesService(prisma as any) };
  };

  it('cancelar una venta PENDIENTE la pasa a CANCELADA', async () => {
    const { prisma, service } = crear('PENDIENTE');

    await service.cancelar(1);

    expect(prisma.venta.update).toHaveBeenCalledWith(expect.objectContaining({ data: { estado: 'CANCELADA' } }));
  });

  it.each([['CONFIRMADA'], ['CANCELADA'], ['ENTREGADA'], [null]])('cancelar una venta %p da error', async (estado) => {
    const { service } = crear(estado);

    await expect(service.cancelar(1)).rejects.toThrow(ConflictException);
  });

  it('entregar una venta CONFIRMADA la pasa a ENTREGADA', async () => {
    const { prisma, service } = crear('CONFIRMADA');

    await service.entregar(1);

    expect(prisma.venta.update).toHaveBeenCalledWith(expect.objectContaining({ data: { estado: 'ENTREGADA' } }));
  });

  it.each([['PENDIENTE'], ['CANCELADA'], ['ENTREGADA'], [null]])('entregar una venta %p da error', async (estado) => {
    const { service } = crear(estado);

    await expect(service.entregar(1)).rejects.toThrow(ConflictException);
  });
});
