const SENSITIVE_ROUTE_PATTERN =
  /^\/(?:api\/auth(?:\/|$)|api\/(?:verify|certificates\/verify|passports\/verify)(?:\/|$)|(?:reset-password|verify-email|register)(?:\/|$))/i;

const SENSITIVE_QUERY_KEY_PATTERN =
  /^(?:token|access_token|refresh_token|reset_token|verification_token|code|secret|key|password|email|sig|signature|auth|session)$/i;

/**
 * Sanitizes request URLs for structured logging so tokens, verification codes,
 * and PII in query parameters are never written to log files (TASK-050 / F36).
 */
export function sanitizeLogUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) {
    return rawUrl;
  }

  const qIndex = rawUrl.indexOf('?');
  if (qIndex === -1) {
    return rawUrl;
  }

  const path = rawUrl.slice(0, qIndex);
  const queryString = rawUrl.slice(qIndex + 1);

  if (SENSITIVE_ROUTE_PATTERN.test(path)) {
    return `${path}?[REDACTED]`;
  }

  const params = new URLSearchParams(queryString);
  let modified = false;
  for (const key of Array.from(params.keys())) {
    if (SENSITIVE_QUERY_KEY_PATTERN.test(key)) {
      params.set(key, '[REDACTED]');
      modified = true;
    }
  }

  return modified ? `${path}?${params.toString()}` : rawUrl;
}

/**
 * Sanitizes parsed query objects for Pino request logging (TASK-050 / F36).
 */
export function sanitizeLogQuery(
  query: Record<string, unknown> | undefined,
  rawUrl?: string,
): Record<string, unknown> | undefined {
  if (!query || typeof query !== 'object') {
    return query;
  }

  const path = rawUrl ? rawUrl.split('?')[0] : '';
  const stripAll = Boolean(path && SENSITIVE_ROUTE_PATTERN.test(path));

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (stripAll || SENSITIVE_QUERY_KEY_PATTERN.test(key)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}
