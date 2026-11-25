import { computed, inject } from '@angular/core';

import { AuthService } from '../auth/auth.service';

const POLLING_MS = 60_000;

export abstract class AlertasPollingBase {
  protected readonly auth = inject(AuthService);

  readonly habilitado = computed(() => {
    const rol = this.auth.user()?.role;
    return rol === 'administrador' || rol === 'encargado_stock';
  });

  private timer?: ReturnType<typeof setInterval>;
  private readonly onFocus = () => this.refresh();

  protected canFetch(): boolean {
    return this.habilitado() && this.auth.isAuthenticated();
  }

  abstract refresh(): void;

  iniciarPolling(): void {
    this.detenerPolling();
    this.refresh();
    this.timer = setInterval(() => this.refresh(), POLLING_MS);
    window.addEventListener('focus', this.onFocus);
  }

  detenerPolling(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
    window.removeEventListener('focus', this.onFocus);
  }
}
