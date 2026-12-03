import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  BackupFile,
  BackupsApiService,
} from '../../core/services/backups/backups.api.service';
import { DialogService } from '../../core/services/dialog/dialog.service';

@Component({
  selector: 'app-backups',
  standalone: true,
  imports: [DatePipe],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <!-- Encabezado -->
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-[#1b1b1b]">
            Copias de Seguridad
          </h1>
          <p class="mt-1 text-sm text-[#4c4546]">
            Respaldos de la base de datos en Google Drive
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="cargarBackups()"
            [disabled]="loading()"
            class="rounded-lg border border-[#e2e8f0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#f8fafc] disabled:opacity-50 transition-colors"
          >
            Actualizar listado
          </button>
          <button
            type="button"
            (click)="generarBackup()"
            [disabled]="creating() || restoring()"
            class="rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e293b] disabled:opacity-50 transition-colors"
          >
            {{ creating() ? 'Generando respaldo...' : 'Generar copia de seguridad' }}
          </button>
        </div>
      </div>

      <!-- Banner de éxito (solo éxito, los errores van a window.alert) -->
      @if (successMsg()) {
        <div class="rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-xs font-medium text-[#166534] flex items-center justify-between">
          <span>{{ successMsg() }}</span>
          <button type="button" (click)="successMsg.set(null)" class="font-bold hover:underline">Cerrar</button>
        </div>
      }

      <!-- Tabla de respaldos -->
      <div class="rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-sm">
        <div class="pb-4 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-[#1b1b1b]">
            Respaldos disponibles ({{ backups().length }})
          </h2>
          <span class="text-xs text-[#64748b]">Almacenamiento: Google Drive</span>
        </div>

        @if (loading()) {
          <div class="py-12 text-center text-sm text-[#4c4546]">
            Consultando copias de seguridad en Google Drive...
          </div>
        } @else if (backups().length === 0) {
          <div class="py-12 text-center text-sm text-[#4c4546]">
            No se encontraron copias de seguridad registradas.
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="bg-[#f3f3f3] text-[#4c4546]">
                  <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Archivo</th>
                  <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Fecha de creación</th>
                  <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em]">Tamaño</th>
                  <th class="px-4 py-3 text-xs font-semibold uppercase tracking-[0.05em] text-right">Acciones</th>
                </tr>
              </thead>
              <tbody class="text-sm text-[#1b1b1b]">
                @for (b of backups(); track b.id) {
                  <tr class="border-t border-[#e2e2e2] hover:bg-[#f9f9f9]">
                    <td class="px-4 py-4 font-semibold">
                      {{ b.name }}
                    </td>
                    <td class="px-4 py-4 text-[#4c4546] tabular-nums">
                      {{ b.createdTime | date:'dd/MM/yyyy HH:mm' }}
                    </td>
                    <td class="px-4 py-4 text-[#4c4546] tabular-nums">
                      {{ formatSize(b.size) }}
                    </td>
                    <td class="px-4 py-4 text-right space-x-2">
                      <button
                        type="button"
                        (click)="descargarBackup(b.name)"
                        [disabled]="restoring()"
                        class="rounded-md border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#0f172a] hover:bg-[#f1f5f9] disabled:opacity-50"
                      >
                        Descargar
                      </button>
                      <button
                        type="button"
                        (click)="confirmarRestauracion(b.name)"
                        [disabled]="restoring() || creating()"
                        class="rounded-md border border-[#cbd5e1] bg-[#eef2f6] px-2.5 py-1 text-xs font-medium text-[#1e293b] hover:bg-[#dfe5ec] disabled:opacity-50"
                      >
                        {{ restoringFile() === b.name ? 'Restaurando...' : 'Restaurar' }}
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Modal de confirmación de restauración -->
      @if (pendingRestoreFile()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div class="w-full max-w-md rounded-xl border border-[#e2e8f0] bg-white p-6 shadow-xl space-y-4">
            <div class="space-y-1.5">
              <h3 class="text-base font-bold text-[#0f172a]">
                Confirmar restauración de base de datos
              </h3>
              <p class="text-xs text-[#475569] leading-relaxed">
                ¿Estás seguro de que querés restaurar la base de datos con el archivo
                <span class="font-mono font-semibold text-[#0f172a]">{{ pendingRestoreFile() }}</span>?
              </p>
              <p class="text-xs font-medium text-[#b91c1c]">
                Esta acción reemplazará los datos actuales del sistema.
              </p>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="cancelarRestauracion()"
                class="rounded-lg border border-[#e2e8f0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-[#f8fafc] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="ejecutarRestauracion()"
                class="rounded-lg bg-[#b91c1c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991b1b] transition-colors"
              >
                Sí, restaurar
              </button>
            </div>
          </div>
        </div>
      }
    </section>
  `,
})
export class BackupsComponent implements OnInit {
  private readonly backupsApi = inject(BackupsApiService);
  private readonly dialog = inject(DialogService);

  readonly backups = signal<BackupFile[]>([]);
  readonly loading = signal(false);
  readonly creating = signal(false);
  readonly restoring = signal(false);
  readonly restoringFile = signal<string | null>(null);
  readonly pendingRestoreFile = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarBackups();
  }

  cargarBackups(): void {
    this.loading.set(true);
    this.backupsApi.listBackups().subscribe({
      next: (list) => {
        this.backups.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        void this.dialog.alert(err?.error?.message ?? 'No se pudieron consultar las copias de seguridad.');
      },
    });
  }

  generarBackup(): void {
    this.creating.set(true);
    this.successMsg.set(null);
    this.backupsApi.createBackup().subscribe({
      next: (res) => {
        this.creating.set(false);
        this.successMsg.set(
          res?.message ?? 'Copia de seguridad generada y subida a Google Drive correctamente.',
        );
        this.cargarBackups();
      },
      error: (err) => {
        this.creating.set(false);
        void this.dialog.alert(err?.error?.message ?? 'Error al generar la copia de seguridad.');
      },
    });
  }

  confirmarRestauracion(filename: string): void {
    this.pendingRestoreFile.set(filename);
  }

  cancelarRestauracion(): void {
    this.pendingRestoreFile.set(null);
  }

  ejecutarRestauracion(): void {
    const filename = this.pendingRestoreFile();
    if (!filename) return;
    this.pendingRestoreFile.set(null);

    this.restoring.set(true);
    this.restoringFile.set(filename);
    this.successMsg.set(null);

    this.backupsApi.restoreBackup(filename).subscribe({
      next: (res) => {
        this.restoring.set(false);
        this.restoringFile.set(null);
        this.successMsg.set(
          res?.message ?? `Base de datos restaurada correctamente desde "${filename}".`,
        );
      },
      error: (err) => {
        this.restoring.set(false);
        this.restoringFile.set(null);
        void this.dialog.alert(err?.error?.message ?? 'Error al restaurar la copia de seguridad.');
      },
    });
  }

  descargarBackup(filename: string): void {
    this.backupsApi.downloadBackup(filename).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        void this.dialog.alert(err?.error?.message ?? 'Error al descargar el archivo de respaldo.');
      },
    });
  }

  formatSize(size: number | string): string {
    const bytes = Number(size);
    if (!bytes || isNaN(bytes)) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }
}
