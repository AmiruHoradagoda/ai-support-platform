import type { TicketListParams, TicketQueueParams } from "./types";

export const ticketKeys = {
  all: (userId: string) => ["tickets", userId] as const,

  myLists: (userId: string) => ["tickets", userId, "mine"] as const,

  myList: (userId: string, params: TicketListParams) =>
    ["tickets", userId, "mine", params] as const,

  detail: (userId: string, ticketId: string) =>
    ["tickets", userId, "detail", ticketId] as const,

  queues: (userId: string) => ["tickets", userId, "queue"] as const,

  queue: (userId: string, params: TicketQueueParams) =>
    ["tickets", userId, "queue", params] as const,

  activities: (userId: string, ticketId: string) =>
    ["tickets", userId, "activity", ticketId] as const,

  activityPage: (
    userId: string,
    ticketId: string,
    page: number,
    limit: number,
  ) => ["tickets", userId, "activity", ticketId, page, limit] as const,
};
