const TZ_BUENOS_AIRES = "America/Argentina/Buenos_Aires";
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Normaliza los Decimal de Prisma (que viajan como string) a number.
 * Los montos en ARS con dos decimales entran holgados en un number.
 */
export function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

export function money(value: unknown): number {
  return Math.round(toNumber(value) * 100) / 100;
}

/** Texto en minúsculas y sin acentos, para búsquedas tolerantes. */
export function normalizarTexto(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function coincideTexto(
  campos: Array<string | number | null | undefined>,
  busqueda: string | undefined,
): boolean {
  const consulta = normalizarTexto(busqueda);
  if (!consulta) return true;
  return campos.some((campo) => normalizarTexto(String(campo ?? "")).includes(consulta));
}

function partesFecha(fecha: string): { anio: number; mes: number; dia: number } {
  const match = ISO_DATE_RE.exec(fecha);
  if (!match || !match[1] || !match[2] || !match[3]) {
    throw new Error(`Fecha inválida: ${fecha}`);
  }
  return {
    anio: Number(match[1]),
    mes: Number(match[2]),
    dia: Number(match[3]),
  };
}

/**
 * Fecha de un campo `@db.Date` (por ejemplo `Lote.fechaVencimiento`).
 * Prisma la serializa como medianoche UTC, así que se toma la parte UTC
 * para no correrla un día al convertir a otra zona horaria.
 */
export function soloFecha(value: string | Date): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value.slice(0, 10);
}

/** Día calendario en Buenos Aires de un timestamp. */
export function fechaBuenosAires(value: string | Date): string {
  const fecha = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ_BUENOS_AIRES,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(fecha);
}

export function fechaHoraLegible(value: string | Date): string {
  const fecha = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: TZ_BUENOS_AIRES,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha);
}

/** Hoy en Buenos Aires con formato YYYY-MM-DD. */
export function hoyBuenosAires(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ_BUENOS_AIRES,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Días entre una fecha (campo date) y hoy. Negativo si ya pasó, 0 si vence hoy.
 * Se comparan partes de fecha en UTC para evitar corrimientos por zona horaria.
 */
export function diasHasta(fecha: string | Date, hoy: string = hoyBuenosAires()): number {
  const objetivo = partesFecha(soloFecha(fecha));
  const actual = partesFecha(soloFecha(hoy));
  const msObjetivo = Date.UTC(objetivo.anio, objetivo.mes - 1, objetivo.dia);
  const msActual = Date.UTC(actual.anio, actual.mes - 1, actual.dia);
  return Math.round((msObjetivo - msActual) / 86_400_000);
}

/** RN-07: un lote que vence hoy ya se considera vencido. */
export function esVencido(fecha: string | Date, hoy: string = hoyBuenosAires()): boolean {
  return diasHasta(fecha, hoy) <= 0;
}

export function sumarDias(fechaISO: string, dias: number): string {
  const { anio, mes, dia } = partesFecha(soloFecha(fechaISO));
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + dias));
  return fecha.toISOString().slice(0, 10);
}

export function rangoUltimosDias(dias: number, hoy: string = hoyBuenosAires()) {
  return { desde: sumarDias(hoy, -dias), hasta: hoy };
}

export function esFechaISO(value: string): boolean {
  return ISO_DATE_RE.test(value) || !Number.isNaN(Date.parse(value));
}

export function redondear(value: number, decimales = 2): number {
  const factor = 10 ** decimales;
  return Math.round(value * factor) / factor;
}
