/**
 * Normaliza el cuerpo de error que devuelve Nest para poder mostrarlo en un `<p>`.
 *
 * Hay dos formas distintas y no son intercambiables:
 * - `throw new BadRequestException('El enlace venció')`  -> `message` es un string.
 * - errores del `ValidationPipe` (main.ts)               -> `message` es un array de strings,
 *   uno por cada regla violada, y están en inglés.
 *
 * Los arrays los reemplazamos por el `fallback` porque verlos crudos no le dice
 * nada útil al usuario en una pantalla de recuperación de contraseña.
 */
export function extractBackendErrorMessage(err: unknown, fallback: string): string {
  const message = (err as { error?: { message?: unknown } })?.error?.message;

  if (typeof message === 'string' && message.trim().length > 0) {
    return message;
  }

  return fallback;
}
