import {
  Controller,
  Get,
  NotImplementedException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { ROLES } from '../auth/types/role';
import { TicketsService } from './tickets.service';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}
  @Post()
  @Roles(ROLES.CUSTOMER)
  createTicket(): never {
    // TODO: Validate input and derive the customer from CurrentUser.
    throw new NotImplementedException('Ticket creation is not implemented');
  }

  @Get()
  @Roles(ROLES.CUSTOMER)
  listOwnTickets(): never {
    // TODO: Scope the query to the authenticated customer's tickets.
    throw new NotImplementedException('Own ticket listing is not implemented');
  }

  // Keep the static queue route before the ticketId route.
  @Get('queue')
  @Roles(ROLES.AGENT, ROLES.ADMIN)
  getSupportQueue(): never {
    throw new NotImplementedException(
      'Support queue retrieval is not implemented',
    );
  }

  @Get(':ticketId')
  @Roles(ROLES.CUSTOMER, ROLES.AGENT, ROLES.ADMIN)
  getTicket(@Param('ticketId', ParseUUIDPipe) ticketId: string): never {
    // TODO: Enforce ownership and staff access rules in the service.
    throw new NotImplementedException(
      `Ticket retrieval is not implemented for ${ticketId}`,
    );
  }

  @Post(':ticketId/claim')
  @Roles(ROLES.AGENT)
  claimTicket(@Param('ticketId', ParseUUIDPipe) ticketId: string): never {
    // TODO: Atomically claim an unassigned ticket for CurrentUser.
    throw new NotImplementedException(
      `Ticket claiming is not implemented for ${ticketId}`,
    );
  }

  @Patch(':ticketId/assign')
  @Roles(ROLES.ADMIN)
  assignTicket(@Param('ticketId', ParseUUIDPipe) ticketId: string): never {
    // TODO: Validate the target agent and assign or reassign the ticket.
    throw new NotImplementedException(
      `Ticket assignment is not implemented for ${ticketId}`,
    );
  }

  @Patch(':ticketId/status')
  @Roles(ROLES.AGENT, ROLES.ADMIN)
  changeTicketStatus(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
  ): never {
    // TODO: Enforce resource access and allowed status transitions.
    throw new NotImplementedException(
      `Ticket status updates are not implemented for ${ticketId}`,
    );
  }

  @Patch(':ticketId/classification')
  @Roles(ROLES.AGENT, ROLES.ADMIN)
  updateTicketClassification(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
  ): never {
    // TODO: Validate category/priority and enforce resource access.
    throw new NotImplementedException(
      `Ticket classification updates are not implemented for ${ticketId}`,
    );
  }
}
