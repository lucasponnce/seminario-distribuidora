export function filtrarEntidades<T extends { activo: boolean }>(
  items: T[],
  searchTerm: string,
  estadoFilter: string,
  searchFields: (item: T) => (string | null | undefined)[],
  compareFn?: (a: T, b: T) => number,
): T[] {
  const term = searchTerm.trim().toLowerCase();
  return items
    .filter((item) => {
      if (estadoFilter === 'activos' && !item.activo) return false;
      if (estadoFilter === 'inactivos' && item.activo) return false;
      if (!term) return true;
      return searchFields(item).some((field) => field?.toLowerCase().includes(term));
    })
    .sort((a, b) => {
      const activeDiff = Number(b.activo) - Number(a.activo);
      if (activeDiff !== 0) return activeDiff;
      return compareFn ? compareFn(a, b) : 0;
    });
}
