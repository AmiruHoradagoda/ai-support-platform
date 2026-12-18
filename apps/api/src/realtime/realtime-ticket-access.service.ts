import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TicketAccessService } from '../tickets/ticket-access.service';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';

@Injectable()
export class RealtimeTicketAccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ticketAccess: TicketAccessService,
  ) {}

  async canReadTicket(
    ticketId: string,
    user: AuthenticatedUser,
  ): Promise<boolean> {
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        id: ticketId,
        ...this.ticketAccess.buildReadScope(user),
      },
      select: {
        id: true,
      },
    });

    return ticket !== null;
  }

  roomName(ticketId: string): string {
    return `ticket:${ticketId.toLowerCase()}`;
  }
}
