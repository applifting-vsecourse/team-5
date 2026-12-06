import { ErrorSource } from '@/generated/prisma/client';
import {
  computeFingerprint,
  normalizePathForFingerprint,
  sanitizePath,
  sanitizeText,
} from './sanitize-error';

describe('sanitize-error utilities', () => {
  describe('sanitizePath', () => {
    it('strips query strings, hashes, and origins', () => {
      expect(
        sanitizePath(
          'https://team-5.vsepractical.applifting.dev/api/dogs/123?email=jan@example.com&token=secret#section',
        ),
      ).toBe('/api/dogs/123');
      expect(sanitizePath('/reset-password?token=abc123&email=a@b.cz')).toBe(
        '/reset-password',
      );
    });

    it('redacts emails appearing in path segments', () => {
      expect(sanitizePath('/users/jan.novak@example.cz/profile')).toBe(
        '/users/[REDACTED_EMAIL]/profile',
      );
    });

    it('normalizes empty or missing paths to /', () => {
      expect(sanitizePath('')).toBe('/');
      expect(sanitizePath(null)).toBe('/');
      expect(sanitizePath(undefined)).toBe('/');
    });
  });

  describe('sanitizeText', () => {
    it('redacts emails, bearer tokens, JWTs, UUIDs, cookies, and query values', () => {
      const jwt =
        'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      const raw = [
        'Failed for user jan.novak@example.cz',
        'Header Bearer my-secret-token-value',
        `jwt=${jwt}`,
        'uuid=550e8400-e29b-41d4-a716-446655440000',
        'https://app.test/dogs?token=topsecret&name=Jan',
        'cookie=better-auth.session_token=xyz123',
      ].join(' | ');

      const sanitized = sanitizeText(raw, 1000);

      expect(sanitized).not.toContain('jan.novak@example.cz');
      expect(sanitized).not.toContain('my-secret-token-value');
      expect(sanitized).not.toContain(jwt);
      expect(sanitized).not.toContain('550e8400-e29b-41d4-a716-446655440000');
      expect(sanitized).not.toContain('topsecret');
      expect(sanitized).not.toContain('xyz123');
      expect(sanitized).toContain('[REDACTED_EMAIL]');
      expect(sanitized).toContain('Bearer [REDACTED]');
      expect(sanitized).toContain('[REDACTED_TOKEN]');
      expect(sanitized).toContain('[REDACTED_UUID]');
    });

    it('truncates long strings to maxLength', () => {
      const longMessage = 'x'.repeat(200);
      const result = sanitizeText(longMessage, 50);
      expect(result.length).toBe(50);
      expect(result.endsWith('...')).toBe(true);
    });
  });

  describe('computeFingerprint', () => {
    it('produces the same fingerprint across different dynamic entity IDs', () => {
      expect(
        normalizePathForFingerprint('/api/dogs/clx1234567890abcdefghijk/goals'),
      ).toBe('/api/dogs/:id/goals');
      expect(
        normalizePathForFingerprint(
          '/api/dogs/550e8400-e29b-41d4-a716-446655440000/goals',
        ),
      ).toBe('/api/dogs/:id/goals');

      const fp1 = computeFingerprint({
        source: ErrorSource.BACKEND,
        method: 'GET',
        path: '/api/dogs/101/goals',
        statusCode: 500,
        message: 'Database connection lost',
      });
      const fp2 = computeFingerprint({
        source: ErrorSource.BACKEND,
        method: 'GET',
        path: '/api/dogs/202/goals',
        statusCode: 500,
        message: 'Database connection lost',
      });

      expect(fp1).toBe(fp2);
      expect(fp1).toHaveLength(64);
    });

    it('produces different fingerprints for different routes or messages', () => {
      const fp1 = computeFingerprint({
        source: ErrorSource.BACKEND,
        method: 'GET',
        path: '/api/dogs',
        statusCode: 500,
        message: 'Error A',
      });
      const fp2 = computeFingerprint({
        source: ErrorSource.BACKEND,
        method: 'GET',
        path: '/api/clients',
        statusCode: 500,
        message: 'Error A',
      });

      expect(fp1).not.toBe(fp2);
    });
  });
});
