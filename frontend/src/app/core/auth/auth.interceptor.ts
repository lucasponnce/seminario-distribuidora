import { HttpInterceptorFn } from '@angular/common/http';

// Endpoints públicos: mandarles el Bearer no aporta nada y, si quedó un token vencido
// en localStorage, sólo suma ruido.
const PUBLIC_AUTH_ENDPOINTS = ['/auth/login', '/auth/forgot-password', '/auth/reset-password'];

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = localStorage.getItem('bf_access_token');

  if (!token || PUBLIC_AUTH_ENDPOINTS.some((endpoint) => request.url.includes(endpoint))) {
    return next(request);
  }

  const authRequest = request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  return next(authRequest);
};
