import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'dateArg',
  standalone: true,
})
export class DateArgPipe implements PipeTransform {
  transform(value: Date | string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') {
      return '—';
    }

    const date = typeof value === 'object' ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '—';
    }

    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
  }
}