export interface Pagina<T> {
  total: number;
  pagina: number;
  limite: number;
  mostrados: number;
  items: T[];
}

export function normalizarLimite(limite: number | undefined, maximo: number, defecto = 20): number {
  const valor = Number.isFinite(limite) ? Math.trunc(limite as number) : defecto;
  return Math.min(maximo, Math.max(1, valor));
}

export function normalizarPagina(pagina: number | undefined): number {
  const valor = Number.isFinite(pagina) ? Math.trunc(pagina as number) : 1;
  return Math.max(1, valor);
}

export function paginar<T>(
  items: T[],
  limite: number | undefined,
  pagina: number | undefined,
  maximo: number,
  defectoLimite = 20,
): Pagina<T> {
  const limiteFinal = normalizarLimite(limite, maximo, defectoLimite);
  const paginaFinal = normalizarPagina(pagina);
  const inicio = (paginaFinal - 1) * limiteFinal;
  const recortados = items.slice(inicio, inicio + limiteFinal);

  return {
    total: items.length,
    pagina: paginaFinal,
    limite: limiteFinal,
    mostrados: recortados.length,
    items: recortados,
  };
}
