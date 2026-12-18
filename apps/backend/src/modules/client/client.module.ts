import { MailModule } from '@/core/email/mail.module';
import { PrismaModule } from '@/core/prisma/prisma.module';
import { AuthModule } from '@/shared/auth/auth.module';
import { Config } from '@/shared/config/config.service';
import { ConfigModule } from '@applifting-io/nestjs-decorated-config';
import { Module } from '@nestjs/common';
import { ClientsController } from './controllers/clients.controller';
import { InvitationsController } from './controllers/invitations.controller';
import { TrainerNotesController } from './controllers/trainer-notes.controller';
import { TrainerProfileController } from './controllers/trainer-profile.controller';
import { InvitationRateLimitGuard } from './guards/invitation-rate-limit.guard';
import { ClientRepository } from './repositories/client.repository';
import { TrainerNoteRepository } from './repositories/trainer-note.repository';
import { TrainerProfileRepository } from './repositories/trainer-profile.repository';
import { ClientsService } from './services/clients.service';
import { TrainerNotesService } from './services/trainer-notes.service';
import { TrainerProfileService } from './services/trainer-profile.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    MailModule,
    ConfigModule.forRootAsync(Config, { validate: true }),
  ],
  controllers: [
    ClientsController,
    InvitationsController,
    TrainerNotesController,
    TrainerProfileController,
  ],
  providers: [
    ClientsService,
    ClientRepository,
    InvitationRateLimitGuard,
    TrainerNotesService,
    TrainerNoteRepository,
    TrainerProfileService,
    TrainerProfileRepository,
  ],
  exports: [ClientsService, ClientRepository],
})
export class ClientModule {}
