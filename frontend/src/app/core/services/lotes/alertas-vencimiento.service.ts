import { Injectable, computed, inject, signal } from '@angular/core';

import { AlertasPollingBase } from '../alertas-polling.base';
import { Lote } from '../../models/lote.model';
import { LotesApiService } from './lotes.api.service';

export interface AlertaLoteVencimiento {
  lote: Lote;
  dias: number;
  diasTexto: string;
}

@Injectable({ providedIn: 'root' })
export class AlertasVencimientoService extends AlertasPollingBase {
  private readonly lotesApi = inject(LotesApiService);

  readonly alertas = signal<AlertaLoteVencimiento[]>([]);
  readonly total = computed(() => this.alertas().length);
  readonly vencidos = computed(() => this.alertas().filter((a) => a.dias < 0).length);

  refresh(): void {
    if (!this.canFetch()) {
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
}