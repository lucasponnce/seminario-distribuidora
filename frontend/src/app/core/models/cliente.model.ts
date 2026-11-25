export type CondicionIva =
  | 'RESPONSABLE_INSCRIPTO'
  | 'MONOTRIBUTISTA'
  | 'EXENTO'
  | 'CONSUMIDOR_FINAL';

export function condicionIvaLabel(value: CondicionIva, short = false): string {
  const labels: Record<CondicionIva, string> = {
    RESPONSABLE_INSCRIPTO: short ? 'Resp. Inscripto' : 'Responsable Inscripto',
    MONOTRIBUTISTA: 'Monotributista',
    EXENTO: 'Exento',
    CONSUMIDOR_FINAL: 'Consumidor Final',
  };
  return labels[value];
}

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
