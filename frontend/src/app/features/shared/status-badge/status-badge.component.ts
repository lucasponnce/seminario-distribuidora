import { NgClass } from '@angular/common';
import { Component, Input } from '@angular/core';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, { pill: string; dot: string }> = {
  success: { pill: 'bg-[#e8f5e9] text-[#2e7d32]', dot: 'bg-[#2e7d32]' },
  warning: { pill: 'bg-[#fff3e0] text-[#ef6c00]', dot: 'bg-[#ef6c00]' },
  danger: { pill: 'bg-[#ffebee] text-[#ba1a1a]', dot: 'bg-[#ba1a1a]' },
  info: { pill: 'bg-[#e3f2fd] text-[#1565c0]', dot: 'bg-[#1565c0]' },
  neutral: { pill: 'bg-[#f3f3f3] text-[#4c4546]', dot: 'bg-[#4c4546]' },
};

const ESTADO_TONES: Record<string, BadgeTone> = {
  CONFIRMADA: 'success',
  ACEPTADA: 'success',
  COMPRA: 'success',
  vigente: 'success',
  PENDIENTE: 'warning',
  AJUSTE: 'warning',
  proximo: 'warning',
  CANCELADA: 'danger',
  RECHAZADA: 'danger',
  VENTA: 'danger',
  vencido: 'danger',
  ENTREGADA: 'info',
  RECIBIDA: 'info',
  DEVOLUCION: 'info',
};

export function toneForEstado(estado: string): BadgeTone {
  return ESTADO_TONES[estado] ?? 'neutral';
}

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [NgClass],
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
      [ngClass]="styles.pill"
    >
      @if (dot) {
        <span class="h-1.5 w-1.5 rounded-full" [ngClass]="styles.dot"></span>
      }
      {{ label }}
    </span>
  `,
})
export class StatusBadgeComponent {
  @Input({ required: true }) label!: string;
  @Input() tone: BadgeTone = 'neutral';
  @Input() dot = true;

  get styles(): { pill: string; dot: string } {
    return TONE_CLASSES[this.tone] ?? TONE_CLASSES.neutral;
  }
}
