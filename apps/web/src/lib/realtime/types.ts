import type { SentMessage } from "@/features/messages/types";
import type { TicketStatus } from "@/features/tickets/types";

export type TicketStatusChangedEvent = {
  ticketId: string;
  status: TicketStatus;
  updatedAt: string;
};

export interface ServerToClientEvents {
  "support.ready": (data: { socketId: string }) => void;

  "message.created": (message: SentMessage) => void;

  "ticket.status.changed": (event: TicketStatusChangedEvent) => void;

  exception: (error: { status: "error"; message: string }) => void;
}

export interface ClientToServerEvents {
  "ticket.join": (
    data: { ticketId: string },
    callback: (response: { status: "joined"; ticketId: string }) => void,
  ) => void;

  "ticket.leave": (
    data: { ticketId: string },
    callback: (response: { status: "left"; ticketId: string }) => void,
  ) => void;
}
