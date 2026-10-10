import { Injectable, signal } from '@angular/core';

export type DialogTone = 'default' | 'danger';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: DialogTone;
  icon?: string;
}

export interface DialogRequest {
  options: ConfirmDialogOptions;
  resolve: (value: boolean) => void;
}

/**
 * Diálogo de confirmación global. Reemplaza `window.confirm()` por una pantalla
 * emergente propia del sistema.
 */
@Injectable({
  providedIn: 'root',
})
export class DialogService {
  private readonly _request = signal<DialogRequest | null>(null);
  readonly request = this._request.asReadonly();

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this._request.set({ options, resolve });
    });
  }

  resolve(value: boolean): void {
    const current = this._request();
    this._request.set(null);
    current?.resolve(value);
  }
}
