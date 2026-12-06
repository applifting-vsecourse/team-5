import { MonitoringService } from '@/modules/monitoring/services/monitoring.service';
import {
  ArgumentsHost,
  BadRequestException,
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
        message: 'Dog not found',
      }),
    );
  });

  it('ignores 400 BadRequestException validation errors', async () => {
    const monitoringService = mock<MonitoringService>();
    const filter = new MonitoringExceptionFilter(monitoringService);
    const { host, status } = createHost();

    await filter.catch(
      new BadRequestException(['name must be a string']),
      host,
    );

    expect(monitoringService.recordBackendError).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(400);
  });

  it('records 5xx HttpExceptions with userId and preserves status', async () => {
    const monitoringService = mock<MonitoringService>();
    const filter = new MonitoringExceptionFilter(monitoringService);
    const { host, status } = createHost();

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
      message: 'Internal server error',
    });
  });
});
