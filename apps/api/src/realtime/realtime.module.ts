import { Module } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeAuthService } from '../auth/realtime-auth.service';
import { UsersModule } from '../users/users.module';
import { RealtimeAuthGuard } from '../auth/guards/realtime-auth.guard';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { PrismaModule } from '../prisma/prisma.module';
import { TicketsModule } from '../tickets/tickets.module';
import { RealtimeTicketAccessService } from './realtime-ticket-access.service';

@Module({
  imports: [AuthModule, UsersModule, PrismaModule, TicketsModule],
  providers: [
    RealtimeGateway,
    RealtimeAuthService,
    RealtimeAuthGuard,
    RealtimeTicketAccessService,
  ],
})
export class RealtimeModule {}
