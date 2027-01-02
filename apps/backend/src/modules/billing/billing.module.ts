import { PrismaModule } from '@/core/prisma/prisma.module';
import { AuthModule } from '@/shared/auth/auth.module';
import { Module } from '@nestjs/common';
import { TariffController } from './controllers/tariff.controller';
import { TrainerActivityRepository } from './repositories/trainer-activity.repository';
import { TariffService } from './services/tariff.service';
import { TrainerActivityService } from './services/trainer-activity.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [TariffController],
  providers: [TrainerActivityRepository, TrainerActivityService, TariffService],
  exports: [TrainerActivityService],
})
export class BillingModule {}
