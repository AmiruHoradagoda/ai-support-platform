import type { TicketStatus } from "../types";

export const TICKET_STATUS_TRANSITIONS: Record<
  TicketStatus,
  readonly TicketStatus[]
> = {
  OPEN: ["IN_PROGRESS", "CLOSED"],

  IN_PROGRESS: ["WAITING_FOR_CUSTOMER", "RESOLVED"],

  WAITING_FOR_CUSTOMER: ["IN_PROGRESS", "RESOLVED"],

  RESOLVED: ["IN_PROGRESS", "CLOSED"],

  CLOSED: [],
};
