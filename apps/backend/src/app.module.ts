import { ConfigModule } from '@applifting-io/nestjs-decorated-config';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { BackupModule } from './core/backup/backup.module';
import { BillingModule } from './modules/billing/billing.module';
import { ClientModule } from './modules/client/client.module';
import { DogModule } from './modules/dog/dog.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';
import { OnboardingModule } from './modules/onboarding/onboarding.module';
import { WelcomeModule } from './modules/welcome/welcome.module';
import { AuthModule } from './shared/auth/auth.module';
import { Config } from './shared/config/config.service';

const imports = [
  ConfigModule.forRootAsync(Config, { validate: true }),
  ThrottlerModule.forRootAsync({
    inject: [Config],
    useFactory: (config: Config) => ({
      throttlers: [
        {
          ttl: config.rateLimitTtlMs,
          limit: config.rateLimitMax,
        },
      ],
    }),
  }),
  BackupModule,
  AuthModule,
  WelcomeModule,
  BillingModule,
  DogModule,
  ClientModule,
  MonitoringModule,
  OnboardingModule,
];

@Module({
  imports,
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
