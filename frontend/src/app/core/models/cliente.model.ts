export type CondicionIva =
  | 'RESPONSABLE_INSCRIPTO'
  | 'MONOTRIBUTISTA'
  | 'EXENTO'
  | 'CONSUMIDOR_FINAL';

export interface Cliente {
  idCliente: number;
  razonSocial: string;
  cuit: string;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  localidad: string | null;
  provincia: string | null;
  condicionIva: CondicionIva;
  activo: boolean;
  fechaAlta?: string;
}
