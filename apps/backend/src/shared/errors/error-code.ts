import { HttpStatus } from '@nestjs/common';

export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNPROCESSABLE_ENTITY: 'UNPROCESSABLE_ENTITY',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  BAD_GATEWAY: 'BAD_GATEWAY',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  HTTP_ERROR: 'HTTP_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

const STATUS_TO_ERROR_CODE: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.BAD_REQUEST,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
  [HttpStatus.PAYLOAD_TOO_LARGE]: ErrorCode.PAYLOAD_TOO_LARGE,
  [HttpStatus.UNPROCESSABLE_ENTITY]: ErrorCode.UNPROCESSABLE_ENTITY,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.TOO_MANY_REQUESTS,
  [HttpStatus.INTERNAL_SERVER_ERROR]: ErrorCode.INTERNAL_ERROR,
  [HttpStatus.BAD_GATEWAY]: ErrorCode.BAD_GATEWAY,
  [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
};

// A domain code thrown by our own code (e.g. TRAINING_ALREADY_PLANNED). Anything
// else in `code` (free text, a library's lowercase code) is not part of the
// contract and falls back to the status mapping.
const CUSTOM_CODE = /^[A-Z][A-Z0-9_]{1,63}$/;

export function resolveErrorCode(
  statusCode: number,
  body?: Record<string, unknown>,
): string {
  const customCode = typeof body?.code === 'string' ? body.code.trim() : '';
  if (CUSTOM_CODE.test(customCode)) {
    return customCode;
  }
  // Nest ValidationPipe produces a 400 BadRequestException with an array of
  // constraint messages. The pipes are configured per controller, so the code
  // is recognised here rather than set in each pipe's exceptionFactory.
  if (statusCode === HttpStatus.BAD_REQUEST && Array.isArray(body?.message)) {
    return ErrorCode.VALIDATION_ERROR;
  }
  return STATUS_TO_ERROR_CODE[statusCode] ?? ErrorCode.HTTP_ERROR;
}
