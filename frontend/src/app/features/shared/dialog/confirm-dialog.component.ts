import { Component, HostListener, inject } from '@angular/core';

import { DialogService } from '../../../core/services/dialog/dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (dialogService.request(); as req) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        (click)="onCancel()"
      >
        <div
          class="w-full max-w-md rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-xl"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-start gap-3">
            <span
              class="material-symbols-outlined text-3xl"
              [class.text-error]="req.options.tone === 'danger'"
              [class.text-primary]="req.options.tone !== 'danger'"
            >
              {{ req.options.icon ?? (req.options.tone === 'danger' ? 'warning' : 'help') }}
            </span>
            <div>
              <h2 id="confirm-dialog-title" class="text-lg font-bold text-on-surface">
                {{ req.options.title }}
              </h2>
              <p class="mt-1 text-sm text-on-surface-variant">{{ req.options.message }}</p>
            </div>
          </div>

          <div class="mt-6 flex justify-end gap-3">
            @if (req.options.cancelText !== '') {
              <button
                type="button"
                class="rounded-lg border border-outline-variant px-4 py-2 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low"
                (click)="onCancel()"
              >
                {{ req.options.cancelText ?? 'Cancelar' }}
              </button>
            }
            <button
              type="button"
              autofocus
              class="rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
              [class.bg-error]="req.options.tone === 'danger'"
              [class.bg-primary]="req.options.tone !== 'danger'"
              (click)="onConfirm()"
            >
              {{ req.options.confirmText ?? 'Confirmar' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly dialogService = inject(DialogService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.dialogService.request()) {
      this.onCancel();
    }
  }

  onConfirm(): void {
    this.dialogService.resolve(true);
  }

  onCancel(): void {
    this.dialogService.resolve(false);
  }
}
