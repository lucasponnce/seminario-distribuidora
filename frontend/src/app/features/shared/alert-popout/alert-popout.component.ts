import { Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-alert-popout',
  standalone: true,
  template: `
    @if (show()) {
      <div role="alert" class="w-full rounded-xl border border-[#e2e2e2] bg-white p-4 shadow-2xl">
        <div class="flex items-start gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" [class]="iconBg">
            <span class="material-symbols-outlined text-xl">{{ icon }}</span>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <h4 class="text-sm font-bold text-[#1b1b1b]">{{ title }}</h4>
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
              {{ message }}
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
                (click)="navegar()"
                class="rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition"
                [class]="btnBg"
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
export class AlertPopoutComponent implements OnInit {
  @Input({ required: true }) storageKey!: string;
  @Input({ required: true }) icon!: string;
  @Input({ required: true }) iconBg!: string;
  @Input({ required: true }) btnBg!: string;
  @Input({ required: true }) title!: string;
  @Input({ required: true }) message!: string;
  @Input({ required: true }) tab!: string;
  @Input({ required: true }) activo = false;

  private readonly router = inject(Router);
  private readonly descartado = signal(false);

  ngOnInit(): void {
    this.descartado.set(sessionStorage.getItem(this.storageKey) === 'true');
  }

  readonly show = computed(() => this.activo && !this.descartado());

  navegar(): void {
    this.router.navigate(['/inventario'], { queryParams: { tab: this.tab } });
    this.cerrar();
  }

  cerrar(): void {
    this.descartado.set(true);
    sessionStorage.setItem(this.storageKey, 'true');
  }
}
