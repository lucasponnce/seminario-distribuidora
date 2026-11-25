import { Observable } from 'rxjs';

import { DialogService } from '../services/dialog/dialog.service';
import { extractErrorMessage } from './api-error.util';

export interface ToggleActivoOptions<T> {
  activo: boolean;
  confirmTitle: string;
  confirmMessage: string;
  request$: () => Observable<T>;
  onSuccess: () => void;
  errorFallback: string;
}

export async function toggleEntidadActiva<T>(
  dialog: DialogService,
  opts: ToggleActivoOptions<T>,
): Promise<void> {
  if (opts.activo) {
    const confirmado = await dialog.confirm({
      title: opts.confirmTitle,
      message: opts.confirmMessage,
      confirmText: 'Dar de baja',
      tone: 'danger',
    });
    if (!confirmado) return;
  }

  opts.request$().subscribe({
    next: () => opts.onSuccess(),
    error: (err) => alert(extractErrorMessage(err, opts.errorFallback)),
  });
}
