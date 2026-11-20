import { Producto } from './producto.model';
import { Usuario } from './usuario.model';

export interface HistorialPrecio {
  idHistorial: number;
  idProducto: number;
  idUsuario: number;
  fechaHora: string;
  precioCostoAnterior: number | null;
  precioCostoNuevo: number | null;
  precioVentaAnterior: number | null;
  precioVentaNuevo: number | null;
  precioMayoristaAnterior: number | null;
  precioMayoristaNuevo: number | null;
  producto?: Pick<Producto, 'idProducto' | 'codigoInterno' | 'descripcion'>;
  usuario?: Pick<Usuario, 'idUsuario' | 'nombre' | 'apellido' | 'username' | 'rol'>;
}

export interface HistorialPreciosPage {
  items: HistorialPrecio[];
  total: number;
  page: number;
  limit: number;
}

export interface FindHistorialPreciosParams {
  idProducto?: number;
  desde?: string;
  hasta?: string;
  page?: number;
  limit?: number;
}