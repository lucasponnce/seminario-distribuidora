import { UserRole } from '../../auth/auth.model';

export interface JwtPayload {
  sub: number;
  username: string;
  rol: string;
  nombre?: string;
}

const ROLE_MAP: Record<string, UserRole> = {
  ADMINISTRADOR: 'administrador',
  VENDEDOR: 'vendedor',
  ENCARGADO_STOCK: 'encargado_stock',
  ENCARGADO_DEVOLUCION: 'encargado_devolucion',
};

export function decodeJwtPayload(token: string): JwtPayload {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Token inválido');
  }
  const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const padded = payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '=');
  const decoded = decodeURIComponent(
    atob(padded)
      .split('')
      .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  );
  return JSON.parse(decoded) as JwtPayload;
}

export function mapBackendRole(rol: string): UserRole {
  const role = ROLE_MAP[rol];

  // Si el backend devuelve un rol desconocido, fallamos cerrado en lugar de
  // asumir privilegios de administrador.
  if (!role) {
    throw new Error(`Rol no reconocido: ${rol}`);
  }

  return role;
}