export type CondicionIvaProveedor =
  | 'RESPONSABLE_INSCRIPTO'
  | 'MONOTRIBUTISTA'
  | 'EXENTO';

export interface Proveedor {
  idProveedor: number;
  razonSocial: string;
  cuit: string;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  condicionIva: CondicionIvaProveedor;
  activo: boolean;
  fechaAlta?: string;
}
