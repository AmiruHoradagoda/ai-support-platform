import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { PrismaModule } from '../prisma/prisma.module';
import { TicketAccessService } from './ticket-access.service';
import { ActivityModule } from '../activity/activity.module';

@Module({
  imports: [PrismaModule, ActivityModule],
  controllers: [TicketsController],
  providers: [TicketsService, TicketAccessService],
  exports: [TicketAccessService],
})
export class TicketsModule {}
