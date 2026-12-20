import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';

import { AiJobsService } from './ai-jobs.service';
import type { AiJobActor } from './ai-job-access.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('ai-jobs')
export class AiJobsController {
  constructor(private readonly aiJobsService: AiJobsService) {}

  @Get(':jobId')
  @Header('Cache-Control', 'no-store')
  @Roles('AGENT', 'ADMIN')
  getJobDetails(
    @Param('jobId', ParseUUIDPipe)
    jobId: string,

    @CurrentUser()
    user: AiJobActor,
  ) {
    return this.aiJobsService.getJobDetails(jobId, user);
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
  @Post(':jobId/retry')
  @HttpCode(HttpStatus.ACCEPTED)
  @Roles('AGENT', 'ADMIN')
  retryJob(
    @Param('jobId', ParseUUIDPipe)
    jobId: string,

    @CurrentUser()
    user: AiJobActor,
  ) {
    return this.aiJobsService.retryJob(jobId, user);
  }
}
