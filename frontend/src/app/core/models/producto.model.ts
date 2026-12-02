import { Categoria } from './categoria.model';

export interface Producto {
  idProducto: number;
  idCategoria: number;
  codigoInterno: string;
  codigoBarras: string | null;
  descripcion: string | null;
  unidadMedida: string | null;
  precioCosto: number;
  precioVenta: number;
  precioVentaMayorista: number;
  stockActual: number;
  stockDisponible: number;
  stockMinimo: number;
  stockMaximo: number | null;
  activo: boolean;
  fechaUltimaActualizacion?: string;
  categoria?: Categoria;
}