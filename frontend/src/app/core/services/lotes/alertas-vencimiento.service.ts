import { Injectable, computed, inject, signal } from '@angular/core';

import { AuthService } from '../../auth/auth.service';
import { Lote } from '../../models/lote.model';
import { LotesApiService } from './lotes.api.service';

const POLLING_MS = 60_000;

export interface AlertaLoteVencimiento {
  lote: Lote;
  dias: number;
  diasTexto: string;
}

@Injectable({ providedIn: 'root' })
export class AlertasVencimientoService {
  private readonly lotesApi = inject(LotesApiService);
  private readonly auth = inject(AuthService);

  readonly alertas = signal<AlertaLoteVencimiento[]>([]);
  readonly total = computed(() => this.alertas().length);
  readonly vencidos = computed(() => this.alertas().filter((a) => a.dias < 0).length);

  readonly habilitado = computed(() => {
    const rol = this.auth.user()?.role;
    return rol === 'administrador' || rol === 'encargado_stock';
  });

  private timer?: ReturnType<typeof setInterval>;
  private readonly onFocus = () => this.refresh();

  refresh(): void {
    if (!this.habilitado() || !this.auth.isAuthenticated()) {
      this.alertas.set([]);
      return;
    }

    this.lotesApi.getAll().subscribe({
      next: (lotes) => {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        const items: AlertaLoteVencimiento[] = lotes
          .filter((l) => l.activo && l.cantidad > 0 && l.fechaVencimiento)
          .map((lote) => {
            const fecha = new Date(lote.fechaVencimiento.slice(0, 10));
            fecha.setHours(0, 0, 0, 0);
            const dias = Math.round((fecha.getTime() - hoy.getTime()) / 86400000);

            let diasTexto = '';
            if (dias < 0) diasTexto = `Venció hace ${Math.abs(dias)} d.`;
            else if (dias === 0) diasTexto = 'Vence hoy';
            else if (dias === 1) diasTexto = 'Vence mañana';
            else diasTexto = `Vence en ${dias} d.`;

            return { lote, dias, diasTexto };
          })
          .filter((item) => item.dias <= 7)
          .sort((a, b) => a.dias - b.dias);

        this.alertas.set(items);
      },
      error: () => this.alertas.set([]),
    });
  }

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