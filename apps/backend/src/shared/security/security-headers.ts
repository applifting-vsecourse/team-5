import type { RequestHandler } from 'express';
import helmet, { type HelmetOptions } from 'helmet';

export function buildSecurityHeadersOptions(
  isProduction: boolean,
): HelmetOptions {
  return {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // Swagger UI (/api/docs) relies on inline scripts/styles and data: images.
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        // Helmet's default CSP enables upgrade-insecure-requests, which breaks
        // Swagger UI over plain HTTP on localhost during local development.
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },
    // Allow the frontend origin to load uploaded dog photos (/uploads, /api/uploads).
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    xFrameOptions: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    strictTransportSecurity: isProduction
      ? { maxAge: 31_536_000, includeSubDomains: true }
      : false,
  };
}

export function createSecurityHeadersMiddleware(
  isProduction: boolean,
): RequestHandler {
  return helmet(buildSecurityHeadersOptions(isProduction));
}
