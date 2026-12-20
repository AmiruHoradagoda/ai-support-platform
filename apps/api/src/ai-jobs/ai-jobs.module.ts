import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { AiJobAccessService } from './ai-job-access.service';
import { AiJobsService } from './ai-jobs.service';
import { TicketAiJobsController } from './ticket-ai-jobs.controller';
import { AiJobsController } from './ai-jobs.controller';
import { AiSuggestionsController } from './ai-suggestions.controller';
import { AiSuggestionReviewService } from './ai-suggestion-review.service';
import { ActivityModule } from '../activity/activity.module';
import { MessagesModule } from '../messages/messages.module';
@Module({
  imports: [PrismaModule, ActivityModule, MessagesModule],
  controllers: [
    TicketAiJobsController,
    AiJobsController,
    AiSuggestionsController,
  ],
  providers: [AiJobAccessService, AiJobsService, AiSuggestionReviewService],

  exports: [AiJobAccessService, AiJobsService],
})
export class AiJobsModule {}
