import { Env } from '@applifting-io/nestjs-decorated-config';
import { Injectable } from '@nestjs/common';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsSemVer,
  IsUrl,
  Matches,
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

  @Env('TRAINING_REMINDER_ENABLED', { expose: true, defaultValue: true })
  @IsBoolean()
  readonly trainingReminderEnabled!: boolean;

  @Env('TRAINING_REMINDER_TIME', { expose: true, defaultValue: '08:00' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  readonly trainingReminderTime!: string;

  @Env('TRAINING_REMINDER_TIMEZONE', {
    expose: true,
    defaultValue: 'Europe/Prague',
  })
  @IsNotEmpty()
  readonly trainingReminderTimezone!: string;

  @Env('GOOGLE_CLIENT_ID')
  @IsOptional()
  readonly googleClientId?: string;

  @Env('GOOGLE_CLIENT_SECRET')
  @IsOptional()
  readonly googleClientSecret?: string;

  @Env('ALERT_EMAIL')
  @IsOptional()
  readonly alertEmail?: string;

  @Env('ALERT_WEBHOOK_URL')
  @IsOptional()
  readonly alertWebhookUrl?: string;

  @Env('ERROR_LOG_RETENTION_DAYS', { defaultValue: 14, expose: true })
  readonly errorLogRetentionDays!: number;

  @Env('DATABASE_URL')
  @IsOptional()
  readonly databaseUrl?: string;

  @Env('BACKUP_S3_ENDPOINT')
  @IsOptional()
  readonly backupS3Endpoint?: string;

  @Env('BACKUP_S3_BUCKET')
  @IsOptional()
  readonly backupS3Bucket?: string;

  @Env('BACKUP_S3_REGION', { defaultValue: 'auto', expose: true })
  @IsOptional()
  readonly backupS3Region!: string;

  @Env('BACKUP_S3_ACCESS_KEY_ID')
  @IsOptional()
  readonly backupS3AccessKeyId?: string;

  @Env('BACKUP_S3_SECRET_ACCESS_KEY')
  @IsOptional()
  readonly backupS3SecretAccessKey?: string;

  @Env('BACKUP_RETENTION_DAYS', { defaultValue: 14, expose: true })
  @IsOptional()
  readonly backupRetentionDays!: number;

  @Env('BACKUP_INTERVAL_HOURS', { defaultValue: 24, expose: true })
  @IsOptional()
  readonly backupIntervalHours!: number;

  @Env('RATE_LIMIT_TTL_MS', { expose: true, defaultValue: 60_000 })
  @IsInt()
  @Min(1)
  readonly rateLimitTtlMs!: number;

  @Env('RATE_LIMIT_MAX', { expose: true, defaultValue: 120 })
  @IsInt()
  @Min(1)
  readonly rateLimitMax!: number;
}
