import { Controller, Get, Header, Param, ParseUUIDPipe } from '@nestjs/common';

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
}
