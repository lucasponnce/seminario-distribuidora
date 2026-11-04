import { ConflictException } from '@nestjs/common';
import { validate } from 'class-validator';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';

describe('CreateCategoryDto', () => {
  it('CP01 - rechaza un número en el campo nombre', async () => {
    const dto = Object.assign(new CreateCategoryDto(), {
      nombre: 123,
      descripcion: 'Productos electrónicos',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'nombre')).toBe(true);
  });

  it('CP02 - rechaza el campo nombre vacío', async () => {
    const dto = Object.assign(new CreateCategoryDto(), {
      nombre: '',
      descripcion: 'Productos electrónicos',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'nombre')).toBe(true);
  });

  it('CP03 - rechaza la ausencia del campo nombre', async () => {
    const dto = Object.assign(new CreateCategoryDto(), {
      descripcion: 'Productos electrónicos',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'nombre')).toBe(true);
  });

  it('CP04 - rechaza un número en el campo descripcion', async () => {
    const dto = Object.assign(new CreateCategoryDto(), {
      nombre: 'Electrónica',
      descripcion: 123,
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'descripcion')).toBe(true);
  });
});

describe('CategoriesService - create', () => {
  const mockPrisma = {
    categoria: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  let service: CategoriesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CategoriesService(mockPrisma as any);
  });

  it('CP05 - rechaza la creación de una categoría cuyo nombre ya existe', async () => {
    const dto = {
      nombre: 'Electrónica',
      descripcion: 'Productos electrónicos',
    };

    mockPrisma.categoria.findFirst.mockResolvedValue({
      id: 1,
      nombre: 'Electrónica',
    });

    await expect(service.create(dto)).rejects.toThrow(
      new ConflictException('La categoría ya existe'),
    );

    expect(mockPrisma.categoria.create).not.toHaveBeenCalled();
  });
});

