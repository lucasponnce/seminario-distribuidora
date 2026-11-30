export const USER_ROLES = [
  'administrador',
  'vendedor',
  'encargado_stock',
  'encargado_devolucion',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  id: string;
  email: string;
  name: string;
  firstName?: string;
  role: UserRole;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}