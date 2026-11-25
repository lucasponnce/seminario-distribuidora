import { DecimalPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [DecimalPipe],
  template: `
    <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e2e2] pt-4">
      <p class="text-xs text-[#4c4546]">
        {{ total | number }} {{ unitLabel }} · Página {{ page }} de {{ totalPages }}
      </p>
      <div class="flex gap-2">
        <button
          (click)="cambiarPagina(page - 1)"
          [disabled]="page <= 1"
          class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Anterior
        </button>
        <button
          (click)="cambiarPagina(page + 1)"
          [disabled]="page >= totalPages"
          class="rounded-lg border border-[#e2e2e2] bg-[#f3f3f3] px-4 py-2 text-sm font-medium text-[#1b1b1b] transition hover:bg-[#e8e8e8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Siguiente
        </button>
      </div>
    </div>
  `,
})
export class PaginationComponent {
  @Input({ required: true }) total = 0;
  @Input({ required: true }) page = 1;
  @Input() limit = 25;
  @Input() unitLabel = 'registros';
  @Output() pageChange = new EventEmitter<number>();

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / this.limit));
  }

  cambiarPagina(nueva: number): void {
    if (nueva < 1 || nueva > this.totalPages) return;
    this.pageChange.emit(nueva);
  }
}
