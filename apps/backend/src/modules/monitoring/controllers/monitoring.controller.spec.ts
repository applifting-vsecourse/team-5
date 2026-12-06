import { ErrorSource } from '@/generated/prisma/client';
import { ReportClientErrorDto } from '@/modules/monitoring/controllers/dto/report-client-error.dto';
import { MonitoringService } from '@/modules/monitoring/services/monitoring.service';
import { Identity } from '@/shared/auth/domain/identity';
import { BetterAuth } from '@/shared/auth/providers/better-auth.provider';
import { ForbiddenException, ValidationPipe } from '@nestjs/common';
import { Request } from 'express';
import { mock } from 'jest-mock-extended';
import { MonitoringController } from './monitoring.controller';

describe('MonitoringController', () => {
  const validationPipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });

  describe('ReportClientErrorDto validation', () => {
    it('accepts valid payload', async () => {
      const dto = await validationPipe.transform(
        {
          path: '/dogs/today',
          message: 'TypeError: boom',
          stack: 'TypeError: boom\n  at App',
        },
        { type: 'body', metatype: ReportClientErrorDto },
      );

      expect(dto).toBeInstanceOf(ReportClientErrorDto);
      expect(dto.path).toBe('/dogs/today');
    });

    it('rejects empty message, overly long fields, and spoofed userId field', async () => {
      await expect(
        validationPipe.transform(
          { path: '/dogs', message: '' },
          { type: 'body', metatype: ReportClientErrorDto },
        ),
      ).rejects.toThrow();

      await expect(
        validationPipe.transform(
          { path: '/dogs', message: 'x'.repeat(1001) },
          { type: 'body', metatype: ReportClientErrorDto },
        ),
      ).rejects.toThrow();

      await expect(
        validationPipe.transform(
          { path: '/dogs', message: 'boom', userId: 'spoofed-user' },
          { type: 'body', metatype: ReportClientErrorDto },
        ),
      ).rejects.toThrow();
    });
  });

  describe('reportClientError', () => {
    it('extracts userId from session when authenticated', async () => {
      const monitoringService = mock<MonitoringService>();
      const betterAuth = {
        api: {
          getSession: jest.fn().mockResolvedValue({
            user: { id: 'session-user-1' },
          }),
        },
      } as unknown as BetterAuth;

      const controller = new MonitoringController(
        monitoringService,
        betterAuth,
      );
      const req = { headers: { cookie: 'session=abc' } } as unknown as Request;

      await controller.reportClientError(
        { path: '/dogs', message: 'Render crash', stack: 'at DogCard' },
        req,
      );

      expect(monitoringService.recordClientError).toHaveBeenCalledWith({
        path: '/dogs',
        message: 'Render crash',
        stack: 'at DogCard',
        userId: 'session-user-1',
      });
    });

    it('applies a strict per-IP rate limit (10 req / 60s) via @Throttle', () => {
      const limit = Reflect.getMetadata(
        'THROTTLER:LIMITdefault',
        MonitoringController.prototype.reportClientError,
      );
      const ttl = Reflect.getMetadata(
        'THROTTLER:TTLdefault',
        MonitoringController.prototype.reportClientError,
      );
      expect(limit).toBe(10);
      expect(ttl).toBe(60_000);
    });

    it('records null userId for anonymous callers', async () => {
      const monitoringService = mock<MonitoringService>();
      const betterAuth = {
        api: {
          getSession: jest.fn().mockResolvedValue(null),
        },
      } as unknown as BetterAuth;

      const controller = new MonitoringController(
        monitoringService,
        betterAuth,
      );
      const req = { headers: {} } as unknown as Request;

      await controller.reportClientError(
        { path: '/login', message: 'Boot crash' },
        req,
      );

      expect(monitoringService.recordClientError).toHaveBeenCalledWith({
        path: '/login',
        message: 'Boot crash',
        stack: undefined,
        userId: null,
      });
    });
  });

  describe('listErrors', () => {
    it('rejects non-admin users with ForbiddenException', async () => {
      const monitoringService = mock<MonitoringService>();
      const betterAuth = {} as BetterAuth;
      const controller = new MonitoringController(
        monitoringService,
        betterAuth,
      );

      await expect(
        controller.listErrors(
          new Identity('u-1', 'user@example.test', 'User', 'user'),
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('returns mapped ErrorLogResponseDto items for admins', async () => {
      const monitoringService = mock<MonitoringService>();
      const betterAuth = {} as BetterAuth;
      monitoringService.getRecentErrors.mockResolvedValue([
        {
          id: 'err-1',
          source: ErrorSource.BACKEND,
          fingerprint: 'fp-1',
          statusCode: 500,
          method: 'GET',
          path: '/api/dogs',
          message: 'DB failure',
          stack: null,
          userId: 'u-1',
          createdAt: new Date('2026-12-02T12:00:00Z'),
        },
      ]);

      const controller = new MonitoringController(
        monitoringService,
        betterAuth,
      );
      const result = await controller.listErrors(
        new Identity('admin-1', 'admin@example.test', 'Admin', 'admin'),
        '25',
      );

      expect(monitoringService.getRecentErrors).toHaveBeenCalledWith(25);
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        id: 'err-1',
        source: ErrorSource.BACKEND,
        path: '/api/dogs',
        createdAt: '2026-12-02T12:00:00.000Z',
      });
    });
  });

  describe('triggerTestAlert', () => {
    it('rejects non-admin users with ForbiddenException', async () => {
      const monitoringService = mock<MonitoringService>();
      const betterAuth = {} as BetterAuth;
      const controller = new MonitoringController(
        monitoringService,
        betterAuth,
      );

      await expect(
        controller.triggerTestAlert(
          new Identity('u-1', 'user@example.test', 'User', 'user'),
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('dispatches a test alert for admin users', async () => {
      const monitoringService = mock<MonitoringService>();
      const betterAuth = {} as BetterAuth;
      monitoringService.sendTestAlert.mockResolvedValue({
        sent: true,
        emailConfigured: true,
        webhookConfigured: false,
      });

      const controller = new MonitoringController(
        monitoringService,
        betterAuth,
      );
      const result = await controller.triggerTestAlert(
        new Identity('admin-1', 'admin@example.test', 'Admin', 'admin'),
      );

      expect(monitoringService.sendTestAlert).toHaveBeenCalledWith('admin-1');
      expect(result).toEqual({
        sent: true,
        emailConfigured: true,
        webhookConfigured: false,
      });
    });
  });
});
