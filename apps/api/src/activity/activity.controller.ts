import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { ActivityService } from './activity.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { ROLES } from '../auth/types/role';
import { TicketPaginationDto } from '../tickets/dto/ticket-pagination.dto';

@Controller('tickets/:ticketId/activity')
@Roles(ROLES.AGENT, ROLES.ADMIN)
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get()
  getTicketActivities(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @Query() dto: TicketPaginationDto,
  ) {
    return this.activityService.getTicketActivities(ticketId, dto);
  }
}
