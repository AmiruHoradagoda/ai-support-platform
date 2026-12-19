import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { AiJobAccessService } from './ai-job-access.service';
import { AiJobsService } from './ai-jobs.service';
import { TicketAiJobsController } from './ticket-ai-jobs.controller';
@Module({
  imports: [PrismaModule],
  controllers: [TicketAiJobsController],
  providers: [AiJobAccessService, AiJobsService],

  exports: [AiJobAccessService, AiJobsService],
})
export class AiJobsModule {}
