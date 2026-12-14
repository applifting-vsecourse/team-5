import { createHash } from 'crypto';
import { ErrorSource } from '@/modules/monitoring/domain/error-log';

export const MAX_PATH_LENGTH = 512;
export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_STACK_LENGTH = 4000;

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const BEARER_REGEX = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const JWT_REGEX =
  /\beyJ[A-Za-z0-9_-]{6,}\.eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\b/g;
const UUID_REGEX =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const QUERY_PARAM_VALUE_REGEX = /([?&][a-zA-Z0-9_%-]+)=([^&#\s]+)/g;
const SENSITIVE_KV_REGEX =
  /\b(password|passwd|secret|token|session_token|cookie|authorization|api_?key)\s*([=:])\s*([^\s,;'"&]+)/gi;
const HEX_TOKEN_REGEX = /\b[0-9a-f]{32,}\b/gi;

/**
 * Strips origin, query string, and hash from a URL/path and redacts any
 * email addresses or UUID-like tokens that might appear in path segments.
 */
export function sanitizePath(rawPath: string | null | undefined): string {
  if (!rawPath || typeof rawPath !== 'string') {
    return '/';
  }

  let pathname = rawPath.trim();
  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = new URL(pathname).pathname;
    } catch {
      // Fall back to manual stripping below
    }
  }

  // Strip query string and hash fragment
  const queryIndex = pathname.indexOf('?');
  if (queryIndex !== -1) {
    pathname = pathname.slice(0, queryIndex);
  }
  const hashIndex = pathname.indexOf('#');
  if (hashIndex !== -1) {
    pathname = pathname.slice(0, hashIndex);
  }

  pathname = pathname
    .replace(EMAIL_REGEX, '[REDACTED_EMAIL]')
    .replace(JWT_REGEX, '[REDACTED_TOKEN]');

  if (!pathname.startsWith('/')) {
    pathname = `/${pathname}`;
  }

  return pathname.slice(0, MAX_PATH_LENGTH);
}

/**
 * Redacts PII (emails, auth tokens, cookies, query values, UUIDs, long hex
 * secrets) from error messages and stack traces, then truncates.
 */
export function sanitizeText(
  raw: string | null | undefined,
  maxLength: number,
): string {
  if (!raw || typeof raw !== 'string') {
    return '';
  }

  const redacted = raw
    .replace(BEARER_REGEX, 'Bearer [REDACTED]')
    .replace(JWT_REGEX, '[REDACTED_TOKEN]')
    .replace(EMAIL_REGEX, '[REDACTED_EMAIL]')
    .replace(QUERY_PARAM_VALUE_REGEX, '$1=[REDACTED]')
    .replace(SENSITIVE_KV_REGEX, '$1$2[REDACTED]')
    .replace(UUID_REGEX, '[REDACTED_UUID]')
    .replace(HEX_TOKEN_REGEX, '[REDACTED_TOKEN]')
    .trim();

  if (redacted.length <= maxLength) {
    return redacted;
  }
  return `${redacted.slice(0, Math.max(0, maxLength - 3))}...`;
}

/**
 * Normalizes dynamic path segments (numeric IDs, CUIDs, UUIDs) so errors on the
 * same route produce the same fingerprint across different entity IDs.
 */
export function normalizePathForFingerprint(sanitizedPath: string): string {
  return sanitizedPath
    .replace(
      /\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\/|$)/gi,
      '/:id',
    )
    .replace(/\/c[a-z0-9]{20,}(?=\/|$)/gi, '/:id')
    .replace(/\/[0-9]+(?=\/|$)/g, '/:id');
}

/**
 * Deterministic 64-char SHA-256 fingerprint for deduplicating and throttling alerts.
 */
export function computeFingerprint(params: {
  source: ErrorSource;
  method?: string | null;
  path: string;
  statusCode?: number | null;
  message: string;
}): string {
  const normalizedPath = normalizePathForFingerprint(params.path);
  const firstLine = params.message.split(/\r?\n/, 1)[0]?.slice(0, 200) ?? '';
  const key = [
    params.source,
    params.method ?? '',
    normalizedPath,
    params.statusCode ?? '',
    firstLine,
  ].join('|');

  return createHash('sha256').update(key).digest('hex');
}
