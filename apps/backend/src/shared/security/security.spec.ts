import { Config } from '@/shared/config/config.service';
import { createSecurityHeadersMiddleware } from '@/shared/security/security-headers';
import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

@Controller('health')
class TestHealthController {
  @Get()
  getHealth(): { status: string } {
    return { status: 'ok' };
  }
}

async function createTestApp(options: {
  isProduction: boolean;
  rateLimitMax?: number;
  rateLimitTtlMs?: number;
}): Promise<{ app: INestApplication; baseUrl: string }> {
  const mockConfig = {
    rateLimitTtlMs: options.rateLimitTtlMs ?? 60_000,
    rateLimitMax: options.rateLimitMax ?? 120,
  };

  const moduleRef = await Test.createTestingModule({
    imports: [
      ThrottlerModule.forRootAsync({
        useFactory: () => ({
          throttlers: [
            {
              ttl: mockConfig.rateLimitTtlMs,
              limit: mockConfig.rateLimitMax,
            },
          ],
        }),
      }),
    ],
    controllers: [TestHealthController],
    providers: [
      {
        provide: Config,
        useValue: mockConfig,
      },
      {
        provide: APP_GUARD,
        useClass: ThrottlerGuard,
      },
    ],
  }).compile();

  const app = moduleRef.createNestApplication({ logger: false });
  app.enableCors({
    origin: ['http://localhost:4050', 'http://localhost:3050'],
    credentials: true,
  });
  app.use(createSecurityHeadersMiddleware(options.isProduction));
  app.setGlobalPrefix('api');

  await app.listen(0, '127.0.0.1');
  const address = app.getHttpServer().address();
  const port = typeof address === 'object' && address ? address.port : 0;

  return {
    app,
    baseUrl: `http://127.0.0.1:${port}`,
  };
}

describe('HTTP security headers and global rate limit', () => {
  jest.setTimeout(15_000);

  let app: INestApplication | undefined;

  afterEach(async () => {
    if (app) {
      await app.close();
      app = undefined;
    }
  });

  it('sets security headers in non-production without HSTS and preserves CORS', async () => {
    const instance = await createTestApp({ isProduction: false });
    app = instance.app;

    const response = await fetch(`${instance.baseUrl}/api/health`, {
      headers: {
        Origin: 'http://localhost:3050',
      },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(response.headers.get('referrer-policy')).toBe(
      'strict-origin-when-cross-origin',
    );
    expect(response.headers.get('cross-origin-resource-policy')).toBe(
      'cross-origin',
    );
    expect(response.headers.get('cross-origin-opener-policy')).toBe(
      'same-origin-allow-popups',
    );
    expect(response.headers.get('strict-transport-security')).toBeNull();
    expect(response.headers.get('x-powered-by')).toBeNull();

    const csp = response.headers.get('content-security-policy');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('upgrade-insecure-requests');

    // CORS remains intact for frontend origin with credentials
    expect(response.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:3050',
    );
    expect(response.headers.get('access-control-allow-credentials')).toBe(
      'true',
    );
  });

  it('enables HSTS and upgrade-insecure-requests in production', async () => {
    const instance = await createTestApp({ isProduction: true });
    app = instance.app;

    const response = await fetch(`${instance.baseUrl}/api/health`);

    expect(response.status).toBe(200);
    expect(response.headers.get('strict-transport-security')).toBe(
      'max-age=31536000; includeSubDomains',
    );
    expect(response.headers.get('content-security-policy')).toContain(
      'upgrade-insecure-requests',
    );
  });

  it('returns 429 Too Many Requests when rate limit is exceeded', async () => {
    const instance = await createTestApp({
      isProduction: false,
      rateLimitMax: 3,
      rateLimitTtlMs: 60_000,
    });
    app = instance.app;

    for (let i = 0; i < 3; i += 1) {
      const response = await fetch(`${instance.baseUrl}/api/health`);
      expect(response.status).toBe(200);
    }

    const blockedResponse = await fetch(`${instance.baseUrl}/api/health`);
    expect(blockedResponse.status).toBe(429);
  });
});
