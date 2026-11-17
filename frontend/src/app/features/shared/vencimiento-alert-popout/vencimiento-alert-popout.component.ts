import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AlertasVencimientoService } from '../../../core/services/lotes/alertas-vencimiento.service';

const STORAGE_KEY = 'bf_vencimiento_popout_dismissed';

@Component({
  selector: 'app-vencimiento-alert-popout',
  standalone: true,
  template: `
    @if (visible()) {
      <div
        role="alert"
        class="w-full rounded-xl border border-[#e2e2e2] bg-white p-4 shadow-2xl"
      >
        <div class="flex items-start gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fef9c3] text-[#ca8a04]">
            <span class="material-symbols-outlined text-xl">event_busy</span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <h4 class="text-sm font-bold text-[#1b1b1b]">Lotes por vencer</h4>
              <button
                type="button"
                (click)="cerrar()"
                class="rounded p-1 text-[#7e7576] transition hover:bg-[#f3f3f3] hover:text-[#1b1b1b]"
                aria-label="Cerrar aviso"
              >
                <span class="material-symbols-outlined text-base leading-none">close</span>
              </button>
            </div>
            <p class="mt-1 text-xs text-[#4c4546]">
              Hay <strong>{{ alertas.total() }}</strong>
              {{ alertas.total() === 1 ? 'lote' : 'lotes' }} con vencimiento en 7 días o menos en depósito.
            </p>
            <div class="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                (click)="cerrar()"
                class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-3 py-1.5 text-xs font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
              >
                Descartar
              </button>
              <button
                type="button"
                (click)="verLotes()"
                class="rounded-lg bg-[#eab308] px-3 py-1.5 text-xs font-bold text-[#1b1b1b] transition hover:bg-[#ca8a04]"
              >
                Ver en inventario
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class VencimientoAlertPopoutComponent {
  protected readonly alertas = inject(AlertasVencimientoService);
  private readonly router = inject(Router);

  private readonly descartado = signal(sessionStorage.getItem(STORAGE_KEY) === 'true');

  readonly visible = computed(() => {
    return this.alertas.habilitado() && this.alertas.total() > 0 && !this.descartado();
  });

  verLotes(): void {
    this.router.navigate(['/inventario'], { queryParams: { tab: 'vencimientos' } });
    this.cerrar();
  }

  cerrar(): void {
    this.descartado.set(true);
    sessionStorage.setItem(STORAGE_KEY, 'true');
  }
}
