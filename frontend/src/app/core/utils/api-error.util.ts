export function extractErrorMessage(err: unknown, fallback: string): string {
  const errorObj = err as { error?: { message?: string | string[] }; message?: string };
  const backendMsg = errorObj?.error?.message;
  if (Array.isArray(backendMsg)) {
    return backendMsg.join('. ');
  }
  if (typeof backendMsg === 'string' && backendMsg.trim()) {
    return backendMsg;
  }
  if (typeof errorObj?.message === 'string' && errorObj.message.trim()) {
    return errorObj.message;
  }
  return fallback;
}
