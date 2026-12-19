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
    // Same-site covers the frontend locally (localhost:3050 -> localhost:4050) and on staging;
    // legacy /uploads routes were removed in ADR 0003 (photos are served via /api/dogs/:id/photo).
    crossOriginResourcePolicy: { policy: 'same-site' },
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
