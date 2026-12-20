import type { TicketListParams } from "./types";

export const ticketKeys = {
  all: (userId: string) => ["tickets", userId] as const,

  myLists: (userId: string) => ["tickets", userId, "mine"] as const,

  myList: (userId: string, params: TicketListParams) =>
    ["tickets", userId, "mine", params] as const,

  detail: (userId: string, ticketId: string) =>
    ["tickets", userId, "detail", ticketId] as const,
};
