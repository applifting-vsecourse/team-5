import { MailModule } from '@/core/email/mail.module';
import { PrismaModule } from '@/core/prisma/prisma.module';
import { AuthModule } from '@/shared/auth/auth.module';
import { Config } from '@/shared/config/config.service';
import { ConfigModule } from '@applifting-io/nestjs-decorated-config';
import { Module } from '@nestjs/common';
import { PaymentController } from './controllers/payment.controller';
import { PricingController } from './controllers/pricing.controller';
import { TariffController } from './controllers/tariff.controller';
import { TrainerActivityRepository } from './repositories/trainer-activity.repository';
import { TrainerPaymentRepository } from './repositories/trainer-payment.repository';
import { PaymentService } from './services/payment.service';
import { TariffService } from './services/tariff.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    // Global already; imported so the module states that it sends email.
    MailModule,
    ConfigModule.forRootAsync(Config, { validate: true }),
  ],
  controllers: [TariffController, PricingController, PaymentController],
  providers: [
    TrainerActivityRepository,
    TariffService,
    TrainerPaymentRepository,
    PaymentService,
  ],
})
export class BillingModule {}
