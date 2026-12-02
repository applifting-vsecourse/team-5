import { Env } from '@applifting-io/nestjs-decorated-config';
import { Injectable } from '@nestjs/common';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsSemVer,
  IsUrl,
  Min,
} from 'class-validator';

/**
 * A config class that is populated from environment variables and enable the use of validation decorators.
 */
@Injectable()
export class Config {
  // basic info
  readonly name: string = 'TrainLoop backend';
  readonly description: string =
    'Backend for TrainLoop, a platform for dog trainers and handlers.';

  @IsSemVer()
  readonly version: string = '0.1.0';

  @Env<string>('CI_COMMIT_SHA', { expose: true })
  @IsOptional()
  readonly gitCommitSha?: string;

  @Env<string>('BETTER_AUTH_SECRET')
  @IsNotEmpty()
  readonly betterAuthSecret!: string;

  @Env('SUPERADMIN_EMAIL', { defaultValue: 'admin@example.com' })
  readonly superadminEmail!: string;

  @Env('SUPERADMIN_PASSWORD', { defaultValue: 'adminpassword' })
  readonly superadminPassword!: string;

  @Env('NODE_ENV', { expose: true })
  @IsOptional()
  readonly nodeEnv?: string;

  @Env('BACKEND_URL', {
    defaultValue: 'http://localhost:4050',
    expose: true,
    removeTrailingSlash: true,
  })
  @IsUrl({ require_tld: false })
  @IsNotEmpty()
  readonly backendUrl!: string;

  @Env('FRONTEND_URL', {
    defaultValue: 'http://localhost:3050',
    expose: true,
    removeTrailingSlash: true,
  })
  @IsUrl({ require_tld: false })
  @IsNotEmpty()
  readonly frontendUrl!: string;

  @Env('FRONTEND_RESET_PASSWORD_ROUTE', {
    defaultValue: 'reset-password',
    expose: true,
  })
  @IsNotEmpty()
  readonly frontendResetPasswordUrl!: string;

  @Env('PORT', { expose: true, defaultValue: 4050 })
  readonly port!: number;

  @Env('RESEND_API_KEY')
  @IsOptional()
  readonly resendApiKey?: string;

  @Env('EMAIL_FROM', {
    expose: true,
    defaultValue: 'TrainLoop <onboarding@resend.dev>',
  })
  @IsNotEmpty()
  readonly emailFrom!: string;

  @Env('SMTP_HOST', { expose: true })
  @IsOptional()
  readonly smtpHost?: string;

  @Env('SMTP_SECURE', { expose: true, defaultValue: false })
  @IsBoolean()
  readonly smtpSecure!: boolean;

  @Env('SMTP_PORT', { expose: true, defaultValue: 1025 })
  readonly smtpPort!: number;

  @Env('SMTP_USERNAME', { expose: true })
  @IsOptional()
  readonly smtpUsername?: string;

  @Env('SMTP_PASSWORD')
  @IsOptional()
  readonly smtpPassword?: string;

  @Env('GOOGLE_CLIENT_ID')
  @IsOptional()
  readonly googleClientId?: string;

  @Env('GOOGLE_CLIENT_SECRET')
  @IsOptional()
  readonly googleClientSecret?: string;

  @Env('RATE_LIMIT_TTL_MS', { expose: true, defaultValue: 60_000 })
  @IsInt()
  @Min(1)
  readonly rateLimitTtlMs!: number;

  @Env('RATE_LIMIT_MAX', { expose: true, defaultValue: 120 })
  @IsInt()
  @Min(1)
  readonly rateLimitMax!: number;
}
