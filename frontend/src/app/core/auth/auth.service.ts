import { Injectable, inject, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';

import { AuthApiService } from '../services/auth/auth.api.service';
import { decodeJwtPayload, mapBackendRole } from '../services/auth/jwt.util';
import { AuthResponse, LoginRequest, User } from './auth.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly authApi = inject(AuthApiService);

  private readonly storageTokenKey = 'bf_access_token';
  private readonly storageUserKey = 'bf_user';

  readonly user = signal<User | null>(this.getStoredUser());

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.authApi.login(credentials).pipe(
      map(({ access_token }) => {
        const payload = decodeJwtPayload(access_token);
        const user: User = {
          id: String(payload.sub),
          email: payload.username,
          name: payload.username,
          firstName: payload.nombre,
          role: mapBackendRole(payload.rol),
        };
        return { accessToken: access_token, user };
      }),
      tap((authResponse) => {
        localStorage.setItem(this.storageTokenKey, authResponse.accessToken);
        localStorage.setItem(this.storageUserKey, JSON.stringify(authResponse.user));
        this.user.set(authResponse.user);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.storageTokenKey);
    localStorage.removeItem(this.storageUserKey);
    this.user.set(null);
  }

  isAuthenticated(): boolean {
    return Boolean(localStorage.getItem(this.storageTokenKey));
  }

  getCurrentUser(): User | null {
    return this.user();
  }

  private getStoredUser(): User | null {
    const rawUser = localStorage.getItem(this.storageUserKey);
    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as User;
    } catch {
      return null;
    }
  }
}