import { Injectable, signal } from '@angular/core';
import { Observable, delay, of, tap } from 'rxjs';

import { AuthResponse, LoginRequest, User } from './auth.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly storageTokenKey = 'bf_access_token';
  private readonly storageUserKey = 'bf_user';

  readonly user = signal<User | null>(this.getStoredUser());

  login(credentials: LoginRequest): Observable<AuthResponse> {
    // TODO backend: sustituir por POST /auth/login cuando exista el endpoint.
    const demoUser: User = {
      id: '1',
      email: credentials.username,
      name: credentials.username.includes('@') ? credentials.username.split('@')[0] : 'Usuario',
      role: 'administrador',
    };

    const response: AuthResponse = {
      accessToken: 'demo-token',
      refreshToken: 'demo-refresh-token',
      user: demoUser,
    };

    return of(response).pipe(
      delay(300),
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