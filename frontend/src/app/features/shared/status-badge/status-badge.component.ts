import { NgClass } from '@angular/common';
import { Component, input } from '@angular/core';

export type StatusVisual = 'success' | 'warning' | 'error' | 'neutral';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [NgClass],
  template: `
    <span
      [ngClass]="badgeClasses"
      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
    >
      <span class="h-1.5 w-1.5 rounded-full" [ngClass]="dotClasses"></span>
      <span>{{ label() }}</span>
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly visual = input<StatusVisual>('neutral');
  readonly label = input.required<string>();

  private readonly visualClasses: Record<StatusVisual, { badge: string; dot: string }> = {
    success: {
      badge: 'bg-success-container text-on-success-container',
      dot: 'bg-success',
    },
    warning: {
      badge: 'bg-warning-container text-on-warning-container',
      dot: 'bg-warning',
    },
    error: {
      badge: 'bg-error-container text-on-error-container',
      dot: 'bg-error',
    },
    neutral: {
      badge: 'bg-surface-container-high text-on-surface-variant',
      dot: 'bg-outline',
    },
  };

  get badgeClasses(): string {
    return this.visualClasses[this.visual()].badge;
  }

  get dotClasses(): string {
    return this.visualClasses[this.visual()].dot;
  }
}