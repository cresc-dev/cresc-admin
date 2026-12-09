import { message } from 'antd';

/** Errors the request layer already toasted (or a 401 that logged out) carry handled. */
export function isHandledError(error: unknown): boolean {
  return Boolean((error as { handled?: boolean } | null)?.handled);
}

/**
 * Toast an error once; skip errors the request layer already toasted so the
 * same failure never shows twice. fallback, when given, replaces the error's
 * own message for callers that want fixed copy.
 */
export function notifyError(error: unknown, fallback?: string) {
  if (isHandledError(error)) {
    return;
  }
  const text =
    fallback ?? (error instanceof Error ? error.message : String(error ?? ''));
  if (text) {
    message.error(text);
  }
}
