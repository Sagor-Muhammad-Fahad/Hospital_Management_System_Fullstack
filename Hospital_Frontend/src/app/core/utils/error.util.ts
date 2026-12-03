import { HttpErrorResponse } from '@angular/common/http';

/**
 * Extracts a human readable message from the various error shapes the
 * ASP.NET Core API can return:
 *   { message: '...' }
 *   { errors: ['...'] }                         (Identity errors)
 *   { errors: { Field: ['...'] }, title }       (ValidationProblemDetails)
 *   { Field: ['...'] }                          (BadRequest(ModelState))
 * Returns null when nothing useful is found.
 */
export function extractApiError(err: unknown): string | null {
  if (!(err instanceof HttpErrorResponse)) {
    return err instanceof Error ? err.message : null;
  }
  const body = err.error;
  if (!body) return null;
  if (typeof body === 'string') return body.length < 300 ? body : null;
  if (typeof body !== 'object') return null;

  const b = body as Record<string, unknown>;
  if (typeof b['message'] === 'string') return b['message'] as string;
  if (typeof b['Message'] === 'string') return b['Message'] as string;

  const errors = b['errors'] ?? b['Errors'];
  if (Array.isArray(errors)) return errors.join(' ');
  if (errors && typeof errors === 'object') {
    return flattenModelState(errors as Record<string, unknown>) || (b['title'] as string) || null;
  }

  // BadRequest(ModelState) => { Field: [msg] }
  const flat = flattenModelState(b);
  if (flat) return flat;
  if (typeof b['title'] === 'string') return b['title'] as string;
  return null;
}

function flattenModelState(obj: Record<string, unknown>): string {
  const msgs: string[] = [];
  for (const v of Object.values(obj)) {
    if (Array.isArray(v)) msgs.push(...v.filter((x) => typeof x === 'string'));
  }
  return msgs.join(' ');
}
