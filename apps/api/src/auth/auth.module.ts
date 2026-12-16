import { Module } from '@nestjs/common';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { createAuth } from './auth.config';
import { AppService } from '../app.service';
import { CsrfGuard } from './guards/csrf.guard';

@Module({
  imports: [
    BetterAuthModule.forRootAsync({
      imports: [PrismaModule],
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => ({
        auth: createAuth(prisma),
        disableTrustedOriginsCors: true,
        bodyParser: {
          json: { enabled: true, limit: '100kb' },
          urlencoded: { enabled: true, extended: false, limit: '100kb' },
        },
      }),
    }),
  ],
  providers: [AppService, CsrfGuard],
})
export class AuthModule {}
