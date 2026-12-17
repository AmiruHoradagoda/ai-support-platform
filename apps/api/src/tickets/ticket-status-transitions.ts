import { TicketStatus } from '../generated/prisma/enums';

export const TICKET_STATUS_TRANSITIONS: Record<
  TicketStatus,
  readonly TicketStatus[]
> = {
  OPEN: [TicketStatus.IN_PROGRESS, TicketStatus.CLOSED],

  IN_PROGRESS: [TicketStatus.WAITING_FOR_CUSTOMER, TicketStatus.RESOLVED],

  WAITING_FOR_CUSTOMER: [TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED],

  RESOLVED: [TicketStatus.IN_PROGRESS, TicketStatus.CLOSED],

  CLOSED: [],
};
