import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';

import { AiJobsService } from './ai-jobs.service';
import type { AiJobActor } from './ai-job-access.service';
import { AiJobListDto } from './dto/ai-job-list.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AiSuggestionListDto } from './dto/ai-suggestion-list.dto';

@Controller('tickets')
export class TicketAiJobsController {
  constructor(private readonly aiJobsService: AiJobsService) {}

  @Get(':ticketId/ai-jobs')
  @Roles('AGENT', 'ADMIN')
  listTicketJobs(
    @Param('ticketId', ParseUUIDPipe)
    ticketId: string,

    @CurrentUser()
    user: AiJobActor,

    @Query()
    dto: AiJobListDto,
  ) {
    return this.aiJobsService.listTicketJobs(ticketId, user, dto);
  }

  @Post(':ticketId/ai-jobs/reply-draft')
  @HttpCode(HttpStatus.ACCEPTED)
  @Roles('AGENT', 'ADMIN')
  requestReplyDraft(
    @Param('ticketId', ParseUUIDPipe)
    ticketId: string,

    @CurrentUser()
    user: AiJobActor,
  ) {
    return this.aiJobsService.requestReplyDraft(ticketId, user);
  }

  @Get(':ticketId/ai-suggestions')
  @Header('Cache-Control', 'no-store')
  @Roles('AGENT', 'ADMIN')
  listTicketSuggestions(
    @Param('ticketId', ParseUUIDPipe)
    ticketId: string,

    @CurrentUser()
    user: AiJobActor,

    @Query()
    dto: AiSuggestionListDto,
  ) {
    return this.aiJobsService.listTicketSuggestions(ticketId, user, dto);
  }
}
