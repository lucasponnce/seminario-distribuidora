import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { StockService } from './stock.service';

// Mock de Prisma: "doble" falso de la base de datos para probar la función aislada.
const crearPrismaMock = (stockActual: number | null, loteCantidad: number | null = 10) => {
  const tx = {
    producto: {
      findUnique: jest.fn().mockResolvedValue(stockActual === null ? null : { idProducto: 1, stockActual }),
      update: jest.fn().mockResolvedValue({}),
    },
    lote: {
      findUnique: jest.fn().mockResolvedValue(loteCantidad === null ? null : { idLote: 1, idProducto: 1, cantidad: loteCantidad }),
      update: jest.fn().mockResolvedValue({}),
    },
    movimientoStock: {
      create: jest.fn().mockImplementation(({ data }) => Promise.resolve(data)),
    },
  };
  const prisma = { $transaction: jest.fn((cb) => cb(tx)) };
  return { prisma, tx };
};

const usuario = { idUsuario: 1 } as any;

describe('StockService.ajustar', () => {
  // Técnica: valores límite sobre stockNuevo = stockActual + cantidad (límite en 0)
  it('stock 10 con ajuste -11 (stock negativo) da error', async () => {
    const { prisma } = crearPrismaMock(10); // Arrange
    const service = new StockService(prisma as any);

    const promesa = service.ajustar({ idProducto: 1, idLote: 1, cantidad: -11, motivo: 'merma' }, usuario); // Act

    await expect(promesa).rejects.toThrow(ConflictException); // Assert
  });

  it('stock 10 con ajuste -10 (justo en el borde, queda en 0) es válido', async () => {
    const { prisma, tx } = crearPrismaMock(10);
    const service = new StockService(prisma as any);

    const resultado = await service.ajustar({ idProducto: 1, idLote: 1, cantidad: -10, motivo: 'merma' }, usuario);

    expect(resultado.stockNuevo).toBe(0);
    expect(tx.producto.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ stockActual: 0 }) }),
    );
  });

  it('stock 10 con ajuste -9 (justo arriba del borde) deja 1', async () => {
    const { prisma } = crearPrismaMock(10);
    const service = new StockService(prisma as any);

    const resultado = await service.ajustar({ idProducto: 1, idLote: 1, cantidad: -9, motivo: 'merma' }, usuario);

    expect(resultado.stockNuevo).toBe(1);
  });

  // Partición válida: ingreso positivo
  it('stock 10 con ajuste +50 suma el stock', async () => {
    const { prisma } = crearPrismaMock(10);
    const service = new StockService(prisma as any);

    const resultado = await service.ajustar({ idProducto: 1, idLote: 1, cantidad: 50, motivo: 'conteo' }, usuario);

    expect(resultado.stockAnterior).toBe(10);
    expect(resultado.stockNuevo).toBe(60);
  });

  it('registra el movimiento como AJUSTE, sin referencia y con motivo recortado (RN-05, RN-11)', async () => {
    const { prisma } = crearPrismaMock(10);
    const service = new StockService(prisma as any);

    const resultado = await service.ajustar({ idProducto: 1, idLote: 1, cantidad: 5, motivo: '  conteo  ' }, usuario);

    expect(resultado.tipoOperacion).toBe('AJUSTE');
    expect(resultado.referenciaId).toBeNull();
    expect(resultado.motivo).toBe('conteo');
  });

  // Partición inválida: motivo
  it.each([[''], ['   '], [undefined]])('motivo %p da error y no abre transacción', async (motivo) => {
    const { prisma } = crearPrismaMock(10);
    const service = new StockService(prisma as any);

    const promesa = service.ajustar({ idProducto: 1, idLote: 1, cantidad: 5, motivo: motivo as any }, usuario);

    await expect(promesa).rejects.toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  // Partición inválida: producto inexistente
  it('producto inexistente da NotFound', async () => {
    const { prisma } = crearPrismaMock(null);
    const service = new StockService(prisma as any);

    const promesa = service.ajustar({ idProducto: 999, idLote: 1, cantidad: 5, motivo: 'x' }, usuario);

    await expect(promesa).rejects.toThrow(NotFoundException);
  });

  it('no actualiza ni registra movimiento cuando el ajuste es inválido', async () => {
    const { prisma, tx } = crearPrismaMock(0);
    const service = new StockService(prisma as any);

    await expect(service.ajustar({ idProducto: 1, idLote: 1, cantidad: -1, motivo: 'x' }, usuario)).rejects.toThrow();

    expect(tx.producto.update).not.toHaveBeenCalled();
    expect(tx.movimientoStock.create).not.toHaveBeenCalled();
  });
});

describe('StockService.findMovimientos (paginación)', () => {
  const crear = () => {
    const prisma = {
      movimientoStock: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
    };
    return { prisma, service: new StockService(prisma as any) };
  };

  // Valores límite de limit: [1, 100]
  it.each([
    [0, 25], // 0 es falsy -> default 25
    [1, 1],
    [100, 100],
    [101, 100],
    [-5, 1],
  ])('limit %p se normaliza a %p', async (entrada, esperado) => {
    const { prisma, service } = crear();

    const r = await service.findMovimientos({ limit: entrada } as any);

    expect(r.limit).toBe(esperado);
    expect(prisma.movimientoStock.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: esperado }));
  });

  it.each([
    [undefined, 1],
    [0, 1],
    [-3, 1],
    [1, 1],
    [4, 4],
  ])('page %p se normaliza a %p y calcula bien el skip', async (entrada, esperado) => {
    const { prisma, service } = crear();

    const r = await service.findMovimientos({ page: entrada, limit: 10 } as any);

    expect(r.page).toBe(esperado);
    expect(prisma.movimientoStock.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: (esperado - 1) * 10 }));
  });
});
