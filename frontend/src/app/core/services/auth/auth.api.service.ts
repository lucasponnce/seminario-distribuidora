import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environments';

export interface LoginApiRequest {
  username: string;
  password: string;
}

export interface LoginApiResponse {
  access_token: string;
}

export interface ForgotPasswordApiPayload {
  email: string;
}

export interface ResetPasswordApiPayload {
  token: string;
  password: string;
}

export interface ChangePasswordApiPayload {
  passwordActual: string;
  passwordNueva: string;
}

export interface AuthMessageApiResponse {
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiURL}/auth`;

  login(body: LoginApiRequest): Observable<LoginApiResponse> {
    return this.http.post<LoginApiResponse>(`${this.baseUrl}/login`, body);
  }

  forgotPassword(body: ForgotPasswordApiPayload): Observable<AuthMessageApiResponse> {
    return this.http.post<AuthMessageApiResponse>(`${this.baseUrl}/forgot-password`, body);
  }

  resetPassword(body: ResetPasswordApiPayload): Observable<AuthMessageApiResponse> {
    return this.http.post<AuthMessageApiResponse>(`${this.baseUrl}/reset-password`, body);
  }

  changePassword(body: ChangePasswordApiPayload): Observable<AuthMessageApiResponse> {
    return this.http.patch<AuthMessageApiResponse>(`${this.baseUrl}/change-password`, body);
  }
}