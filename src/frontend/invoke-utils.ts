/**
 * Unwrap a @forge/bridge invoke() response. invoke() is typed as
 * `T | { body: T; metadata?: ... }` — at runtime it is the payload
 * itself unless metadata was requested, in which case it is wrapped.
 */
export function unwrapInvoke<T>(res: T | { body: T; metadata?: unknown }): T {
  if (res !== null && typeof res === 'object' && 'body' in (res as Record<string, unknown>)) {
    return (res as { body: T }).body;
  }
  return res as T;
}
