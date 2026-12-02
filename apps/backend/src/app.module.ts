import { ConfigModule } from '@applifting-io/nestjs-decorated-config';
import { Module } from '@nestjs/common';
import { BackupModule } from './core/backup/backup.module';
import { ClientModule } from './modules/client/client.module';
import { DogModule } from './modules/dog/dog.module';
import { WelcomeModule } from './modules/welcome/welcome.module';
import { AuthModule } from './shared/auth/auth.module';
import { Config } from './shared/config/config.service';

const imports = [
  ConfigModule.forRootAsync(Config, { validate: true }),
  BackupModule,
  AuthModule,
  WelcomeModule,
  DogModule,
  ClientModule,
];

@Module({
  imports,
})
export class AppModule {}
