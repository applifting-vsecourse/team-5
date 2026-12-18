import { HttpStatus } from '@nestjs/common';
import { ErrorCode, resolveErrorCode } from './error-code';

describe('resolveErrorCode (#365)', () => {
  it('maps standard HTTP error statuses to stable machine-readable codes', () => {
    expect(resolveErrorCode(HttpStatus.BAD_REQUEST)).toBe(
      ErrorCode.BAD_REQUEST,
    );
    expect(resolveErrorCode(HttpStatus.UNAUTHORIZED)).toBe(
      ErrorCode.UNAUTHORIZED,
    );
    expect(resolveErrorCode(HttpStatus.FORBIDDEN)).toBe(ErrorCode.FORBIDDEN);
    expect(resolveErrorCode(HttpStatus.NOT_FOUND)).toBe(ErrorCode.NOT_FOUND);
    expect(resolveErrorCode(HttpStatus.CONFLICT)).toBe(ErrorCode.CONFLICT);
    expect(resolveErrorCode(HttpStatus.PAYLOAD_TOO_LARGE)).toBe(
      ErrorCode.PAYLOAD_TOO_LARGE,
    );
    expect(resolveErrorCode(HttpStatus.UNPROCESSABLE_ENTITY)).toBe(
      ErrorCode.UNPROCESSABLE_ENTITY,
    );
    expect(resolveErrorCode(HttpStatus.TOO_MANY_REQUESTS)).toBe(
      ErrorCode.TOO_MANY_REQUESTS,
    );
    expect(resolveErrorCode(HttpStatus.INTERNAL_SERVER_ERROR)).toBe(
      ErrorCode.INTERNAL_ERROR,
    );
    expect(resolveErrorCode(HttpStatus.BAD_GATEWAY)).toBe(
      ErrorCode.BAD_GATEWAY,
    );
    expect(resolveErrorCode(HttpStatus.SERVICE_UNAVAILABLE)).toBe(
      ErrorCode.SERVICE_UNAVAILABLE,
    );
  });

  it('classifies 400 with message array as VALIDATION_ERROR', () => {
    expect(
      resolveErrorCode(HttpStatus.BAD_REQUEST, {
        message: ['name should not be empty'],
      }),
    ).toBe(ErrorCode.VALIDATION_ERROR);
  });

  it('preserves explicit non-empty custom domain code from the exception body', () => {
    expect(
      resolveErrorCode(HttpStatus.CONFLICT, {
        code: ' TRAINING_ALREADY_PLANNED ',
        message: 'Already planned on this day',
      }),
    ).toBe('TRAINING_ALREADY_PLANNED');
  });

  it('ignores blank custom code and falls back to status mapping', () => {
    expect(
      resolveErrorCode(HttpStatus.CONFLICT, {
        code: '   ',
        message: 'Conflict',
      }),
    ).toBe(ErrorCode.CONFLICT);
  });

  it('ignores a custom code that is not an UPPER_SNAKE_CASE identifier', () => {
    for (const code of ['already planned', 'econnrefused', 'A'.repeat(80)]) {
      expect(resolveErrorCode(HttpStatus.CONFLICT, { code })).toBe(
        ErrorCode.CONFLICT,
      );
    }
  });

  it('falls back to HTTP_ERROR for unmapped status codes', () => {
    expect(resolveErrorCode(418)).toBe(ErrorCode.HTTP_ERROR);
  });
});
