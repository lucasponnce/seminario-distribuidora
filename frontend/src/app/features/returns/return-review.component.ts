import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  Devolucion,
  EstadoRevisionDevolucion,
  ReviewDevolucionPayload,
} from '../../core/models/devolucion.model';

@Component({
  selector: 'app-return-review',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div class="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-6 shadow-lg">
        <div class="mb-6 flex items-start justify-between">
          <div>
            <h3 class="text-xl font-semibold text-[#1b1b1b]">Revisión de devolución #{{ devolucion.idDevolucion }}</h3>
            <p class="mt-1 text-sm text-[#4c4546]">Venta #{{ devolucion.idVenta }} · {{ devolucion.venta?.numeroComprobante }}</p>
          </div>
          <button
            type="button"
            (click)="onCancel()"
            class="rounded p-1 text-[#4c4546] transition hover:bg-[#f3f3f3]"
            aria-label="Cerrar"
          >
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <div class="mb-5 grid grid-cols-1 gap-3 rounded-lg bg-[#f9f9f9] p-4 text-sm sm:grid-cols-2">
          <div>
            <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Cliente</span>
            <span class="font-medium text-[#1b1b1b]">{{ devolucion.venta?.cliente?.razonSocial ?? 'Cliente #' + devolucion.idVenta }}</span>
          </div>
          <div>
            <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Registrada</span>
            <span class="font-medium text-[#1b1b1b]">{{ formatFechaHora(devolucion.fechaHora) }}</span>
          </div>
          <div>
            <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Registrada por</span>
            <span class="font-medium text-[#1b1b1b]">
              {{ devolucion.usuarioRegistra?.nombre }} {{ devolucion.usuarioRegistra?.apellido }}
            </span>
          </div>
          <div>
            <span class="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7e7576]">Motivo</span>
            <span class="font-medium text-[#1b1b1b]">{{ devolucion.motivo }}</span>
          </div>
        </div>

        <div class="mb-5">
          <h4 class="mb-2 text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Productos devueltos</h4>
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="bg-[#f3f3f3] text-[#4c4546]">
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em]">Producto</th>
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Cantidad</th>
                  <th class="px-3 py-2 text-xs font-semibold uppercase tracking-[0.05em] text-right">Stock actual</th>
                </tr>
              </thead>
              <tbody class="text-[#1b1b1b]">
                @for (detalle of devolucion.detalles ?? []; track detalle.idDetalleDevolucion) {
                  <tr class="border-t border-[#e2e2e2]">
                    <td class="px-3 py-3">
                      <div class="font-medium">{{ detalle.producto?.descripcion ?? 'Producto #' + detalle.idProducto }}</div>
                      <div class="font-mono text-xs text-[#7e7576]">{{ detalle.producto?.codigoInterno }}</div>
                    </td>
                    <td class="px-3 py-3 text-right font-semibold">{{ detalle.cantidad }}</td>
                    <td class="px-3 py-3 text-right">{{ detalle.producto?.stockActual ?? '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4 border-t border-[#e2e2e2] pt-4">
          <div>
            <h4 class="mb-2 text-xs font-semibold uppercase tracking-[0.05em] text-[#4c4546]">Resultado de la revisión *</h4>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                class="flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition"
                [class.border-[#2e7d32]]="estadoSeleccionado === 'ACEPTADA'"
                [class.bg-[#e8f5e9]]="estadoSeleccionado === 'ACEPTADA'"
                [class.border-[#e2e2e2]]="estadoSeleccionado !== 'ACEPTADA'"
              >
                <input type="radio" formControlName="estado" value="ACEPTADA" (change)="onEstadoChange('ACEPTADA')" class="mt-1" />
                <span>
                  <span class="block text-sm font-semibold text-[#1b1b1b]">Aceptar devolución</span>
                  <span class="block text-xs text-[#4c4546]">El producto se reincorpora al stock disponible.</span>
                </span>
              </label>

              <label
                class="flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition"
                [class.border-[#ba1a1a]]="estadoSeleccionado === 'RECHAZADA'"
                [class.bg-[#ffebee]]="estadoSeleccionado === 'RECHAZADA'"
                [class.border-[#e2e2e2]]="estadoSeleccionado !== 'RECHAZADA'"
              >
                <input type="radio" formControlName="estado" value="RECHAZADA" (change)="onEstadoChange('RECHAZADA')" class="mt-1" />
                <span>
                  <span class="block text-sm font-semibold text-[#1b1b1b]">Rechazar devolución</span>
                  <span class="block text-xs text-[#4c4546]">El stock no se modifica. Las observaciones son obligatorias.</span>
                </span>
              </label>
            </div>
            @if (form.get('estado')?.touched && form.get('estado')?.hasError('required')) {
              <p class="mt-1 text-xs text-[#ba1a1a]">Seleccioná aceptar o rechazar.</p>
            }
          </div>

          <div>
            <label for="observaciones" class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4c4546]">
              Observaciones {{ estadoSeleccionado === 'RECHAZADA' ? '*' : '(opcional)' }}
            </label>
            <textarea
              id="observaciones"
              formControlName="observaciones"
              rows="3"
              maxlength="300"
              placeholder="Detalle del resultado de la revisión..."
              class="w-full rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-3 text-sm text-[#1b1b1b] outline-none focus:border-[#000000]"
              [style.border-color]="(form.get('observaciones')?.touched && form.get('observaciones')?.invalid) ? '#ba1a1a' : ''"
            ></textarea>
            <div class="mt-1 flex justify-between">
              @if (form.get('observaciones')?.touched && (form.get('observaciones')?.hasError('required') || form.get('observaciones')?.hasError('pattern'))) {
                <p class="text-xs text-[#ba1a1a]">Las observaciones son obligatorias al rechazar.</p>
              } @else {
                <span></span>
              }
              <span class="text-[11px] text-[#7e7576]">{{ form.get('observaciones')?.value?.length ?? 0 }}/300</span>
            </div>
          </div>

          @if (errorMessage()) {
            <div class="flex items-start gap-2 rounded-lg border border-[#ffcdd2] bg-[#ffebee] p-3 text-xs font-medium text-[#ba1a1a]">
              <span class="material-symbols-outlined text-base">error</span>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <div class="flex justify-end gap-3 border-t border-[#e2e2e2] pt-4">
            <button
              type="button"
              (click)="onCancel()"
              class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2.5 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="form.invalid || isSaving()"
              class="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50"
              [class.bg-[#2e7d32]]="estadoSeleccionado === 'ACEPTADA'"
              [class.hover:bg-[#1b5e20]]="estadoSeleccionado === 'ACEPTADA'"
              [class.bg-[#ba1a1a]]="estadoSeleccionado === 'RECHAZADA'"
              [class.hover:bg-[#93000a]]="estadoSeleccionado === 'RECHAZADA'"
              [class.bg-[#000000]]="estadoSeleccionado === ''"
              [class.hover:bg-[#303030]]="estadoSeleccionado === ''"
            >
              {{ isSaving() ? 'Guardando...' : estadoSeleccionado === 'ACEPTADA' ? 'Aceptar devolución' : estadoSeleccionado === 'RECHAZADA' ? 'Rechazar devolución' : 'Confirmar revisión' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ReturnReviewComponent implements OnInit {
  @Input({ required: true }) devolucion!: Devolucion;
  @Output() save = new EventEmitter<ReviewDevolucionPayload>();
  @Output() cancel = new EventEmitter<void>();

  form: FormGroup;
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  private readonly fb = inject(FormBuilder);

  constructor() {
    this.form = this.fb.group({
      estado: ['' as EstadoRevisionDevolucion | '', [Validators.required]],
      observaciones: ['', [Validators.maxLength(300)]],
    });
  }

  ngOnInit(): void {
    this.form.patchValue({ observaciones: this.devolucion.observaciones ?? '' });
  }

  get estadoSeleccionado(): EstadoRevisionDevolucion | '' {
    return this.form.get('estado')?.value;
  }

  onEstadoChange(estado: EstadoRevisionDevolucion): void {
    this.form.get('estado')?.setValue(estado);
    const observaciones = this.form.get('observaciones');
    if (!observaciones) return;

    if (estado === 'RECHAZADA') {
      observaciones.setValidators([Validators.required, Validators.pattern(/\S/), Validators.maxLength(300)]);
    } else {
      observaciones.setValidators([Validators.maxLength(300)]);
    }
    observaciones.updateValueAndValidity();
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    this.errorMessage.set('');

    if (this.form.invalid) return;

    const raw = this.form.getRawValue();
    const observaciones = String(raw.observaciones ?? '').trim();

    this.isSaving.set(true);
    this.save.emit({
      estado: raw.estado as EstadoRevisionDevolucion,
      observaciones: observaciones || undefined,
    });
  }

  setSaving(value: boolean): void {
    this.isSaving.set(value);
  }

  setError(message: string | null): void {
    this.errorMessage.set(message ?? '');
    this.isSaving.set(false);
  }

  onCancel(): void {
    this.cancel.emit();
  }

  formatFechaHora(value: string | null | undefined): string {
    if (!value) return '—';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '—';

    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = date.getFullYear();
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');

    return `${d}/${m}/${y} ${h}:${min}`;
  }
}
