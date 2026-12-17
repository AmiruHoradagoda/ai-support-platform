import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { ROLES } from '../auth/types/role';
import { TicketsService } from './tickets.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';
import { CreateTicketDto } from './dto/create-ticket.dto';
// import { AssignTicketDto } from './dto/assign-ticket.dto';
// import { ChangeTicketStatusDto } from './dto/change-ticket-status.dto';
// import { UpdateTicketClassificationDto } from './dto/update-ticket-classification.dto';
import { TicketListDto, TicketQueueDto } from './dto/ticket-list.dto';
import { AssignTicketDto } from './dto/assign-ticket.dto';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}
  @Post()
  @Roles(ROLES.CUSTOMER)
  createTicket(
    @Body() dto: CreateTicketDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.createTicket(user.id, dto);
  }

  @Get()
  @Roles(ROLES.CUSTOMER)
  listMyTickets(
    @Query() dto: TicketListDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.listMyTickets(user.id, dto);
  }

  @Get('queue')
  @Roles(ROLES.AGENT, ROLES.ADMIN)
  listTicketQueue(@Query() dto: TicketQueueDto) {
    return this.ticketsService.listTicketQueue(dto);
  }

  @Get(':ticketId')
  @Roles(ROLES.CUSTOMER, ROLES.AGENT, ROLES.ADMIN)
  getTicketDetails(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.getTicketDetails(ticketId, user);
  }

  @Post(':ticketId/claim')
  @HttpCode(HttpStatus.OK) // to override default 201 to 200
  @Roles(ROLES.AGENT)
  claimTicket(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.claimTicket(ticketId, user.id);
  }

  @Patch(':ticketId/assign')
  @Roles(ROLES.ADMIN)
  assignTicket(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @Body() dto: AssignTicketDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ticketsService.assignTicket(ticketId, user.id, dto);
  }

  @Patch(':ticketId/status')
  @Roles(ROLES.AGENT, ROLES.ADMIN)
  updateTicketStatus(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateTicketStatusDto,
  ) {
    return this.ticketsService.updateTicketStatus(ticketId, user, dto);
  }

  // @Patch(':ticketId/classification')
  // @Roles(ROLES.AGENT, ROLES.ADMIN)
  // updateTicketClassification(
  //   @Param('ticketId', ParseUUIDPipe) ticketId: string,
  //   @Body() dto: UpdateTicketClassificationDto,
  //   @CurrentUser() user: AuthenticatedUser,
  // ) {
  //   return this.ticketsService.updateTicketClassification(ticketId, dto, user);
  // }
}
