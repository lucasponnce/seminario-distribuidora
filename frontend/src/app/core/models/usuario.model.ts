export const ROLES_USUARIO = [
  'ADMINISTRADOR',
  'VENDEDOR',
  'ENCARGADO_STOCK',
  'ENCARGADO_DEVOLUCION',
] as const;

export type RolUsuario = (typeof ROLES_USUARIO)[number];

export const ROL_USUARIO_LABELS: Record<RolUsuario, string> = {
  ADMINISTRADOR: 'Administrador',
  VENDEDOR: 'Vendedor',
  ENCARGADO_STOCK: 'Encargado de Stock',
  ENCARGADO_DEVOLUCION: 'Encargado de Devoluciones',
};

export interface Usuario {
  idUsuario: number;
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  rol: RolUsuario;
  activo: boolean;
  fechaAlta: string;
  telefono?: string | null;
}

export interface CreateUsuarioPayload {
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password: string;
  rol: RolUsuario;
  telefono?: string | null;
}

export type UpdateUsuarioPayload = Partial<CreateUsuarioPayload> & { activo?: boolean };