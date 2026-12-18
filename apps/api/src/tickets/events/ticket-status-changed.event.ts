import type { TicketStatus } from '../../generated/prisma/enums';

export interface TicketStatusChangedEvent {
  ticketId: string;
  status: TicketStatus;
  updatedAt: Date;
}
