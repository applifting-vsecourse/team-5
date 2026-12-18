import { MonitoringService } from '@/modules/monitoring/services/monitoring.service';
import { ErrorCode } from '@/shared/errors/error-code';
import {
  ArgumentsHost,
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { mock } from 'jest-mock-extended';
import { MonitoringExceptionFilter } from './monitoring-exception.filter';

describe('MonitoringExceptionFilter', () => {
  const createHost = (requestOverrides?: Record<string, unknown>) => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const response = {
      status,
      headersSent: false,
    };
    const request = {
      method: 'GET',
      originalUrl: '/api/dogs?filter=secret',
      headers: {},
      session: { user: { id: 'user-123' } },
      ...requestOverrides,
    };
    const host = {
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as unknown as ArgumentsHost;

    return { host, request, response, status, json };
  };

  it('ignores 4xx HttpExceptions and preserves their HTTP response', async () => {
    const monitoringService = mock<MonitoringService>();
    const filter = new MonitoringExceptionFilter(monitoringService);
    const { host, status, json } = createHost();

    await filter.catch(new NotFoundException('Dog not found'), host);

    expect(monitoringService.recordBackendError).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        code: ErrorCode.NOT_FOUND,
        message: 'Dog not found',
      }),
    );
  });

  it('ignores 400 BadRequestException validation errors and sets VALIDATION_ERROR code', async () => {
    const monitoringService = mock<MonitoringService>();
    const filter = new MonitoringExceptionFilter(monitoringService);
    const { host, status, json } = createHost();

    await filter.catch(
      new BadRequestException(['name must be a string']),
      host,
    );

    expect(monitoringService.recordBackendError).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: ErrorCode.VALIDATION_ERROR,
        message: ['name must be a string'],
      }),
    );
  });

  it('adds machine-readable code for string responses, domain exceptions, and custom codes', async () => {
    const monitoringService = mock<MonitoringService>();
    const filter = new MonitoringExceptionFilter(monitoringService);

    const stringCase = createHost();
    await filter.catch(
      new HttpException('Too fast', HttpStatus.TOO_MANY_REQUESTS),
      stringCase.host,
    );
    expect(stringCase.status).toHaveBeenCalledWith(429);
    expect(stringCase.json).toHaveBeenCalledWith({
      statusCode: 429,
      code: ErrorCode.TOO_MANY_REQUESTS,
      message: 'Too fast',
    });

    const forbiddenCase = createHost();
    await filter.catch(
      new ForbiddenException('Access denied'),
      forbiddenCase.host,
    );
    expect(forbiddenCase.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        code: ErrorCode.FORBIDDEN,
        message: 'Access denied',
      }),
    );

    const customCodeCase = createHost();
    await filter.catch(
      new ConflictException({
        code: 'GOAL_ARCHIVED',
        message: 'Goal is archived',
      }),
      customCodeCase.host,
    );
    expect(customCodeCase.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        code: 'GOAL_ARCHIVED',
        message: 'Goal is archived',
      }),
    );
    const badRequestStringCase = createHost();
    await filter.catch(
      new BadRequestException('Invalid date'),
      badRequestStringCase.host,
    );
    expect(badRequestStringCase.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: ErrorCode.BAD_REQUEST,
        message: 'Invalid date',
      }),
    );

    const blankCodeCase = createHost();
    await filter.catch(
      new ConflictException({
        statusCode: 200,
        code: '   ',
        message: 'Already exists',
      }),
      blankCodeCase.host,
    );
    expect(blankCodeCase.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        code: ErrorCode.CONFLICT,
        message: 'Already exists',
      }),
    );
  });

  it('records 5xx HttpExceptions with userId and preserves status and code', async () => {
    const monitoringService = mock<MonitoringService>();
    const filter = new MonitoringExceptionFilter(monitoringService);
    const { host, status, json } = createHost();

    await filter.catch(
      new InternalServerErrorException('Upstream failed'),
      host,
    );

    expect(monitoringService.recordBackendError).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        method: 'GET',
        path: '/api/dogs?filter=secret',
        message: 'Upstream failed',
        userId: 'user-123',
      }),
    );
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Internal server error',
    });
  });

  it('keeps the user-facing message of a deliberate 502', async () => {
    const monitoringService = mock<MonitoringService>();
    const filter = new MonitoringExceptionFilter(monitoringService);
    const { host, status, json } = createHost();

    await filter.catch(
      new BadGatewayException('Odeslání e-mailu se nezdařilo.'),
      host,
    );

    expect(monitoringService.recordBackendError).toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(502);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 502,
        code: ErrorCode.BAD_GATEWAY,
        message: 'Odeslání e-mailu se nezdařilo.',
      }),
    );
  });

  it('records unhandled errors and never leaks internal error messages to clients', async () => {
    const monitoringService = mock<MonitoringService>();
    const filter = new MonitoringExceptionFilter(monitoringService);
    const { host, status, json } = createHost({ session: undefined });

    await filter.catch(new Error('SELECT * FROM secret_table failed'), host);

    expect(monitoringService.recordBackendError).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        message: 'SELECT * FROM secret_table failed',
        userId: null,
      }),
    );
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Internal server error',
    });
  });
});
