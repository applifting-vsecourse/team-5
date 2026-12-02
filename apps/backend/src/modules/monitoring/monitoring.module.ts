import { MailModule } from '@/core/email/mail.module';
import { PrismaModule } from '@/core/prisma/prisma.module';
import { AuthModule } from '@/shared/auth/auth.module';
import { Config } from '@/shared/config/config.service';
import { ConfigModule } from '@applifting-io/nestjs-decorated-config';
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MonitoringController } from './controllers/monitoring.controller';
import { MonitoringExceptionFilter } from './filters/monitoring-exception.filter';
import { MonitoringRepository } from './repositories/monitoring.repository';
import { MonitoringService } from './services/monitoring.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    MailModule,
    ConfigModule.forRootAsync(Config, { validate: true }),
  ],
  controllers: [MonitoringController],
  providers: [
    MonitoringRepository,
    MonitoringService,
    {
      provide: APP_FILTER,
      useClass: MonitoringExceptionFilter,
    },
  ],
  exports: [MonitoringService],
})
export class MonitoringModule {}
