export const messageKeys = {
  ticket: (userId: string, ticketId: string) =>
    ["messages", userId, ticketId] as const,

  list: (userId: string, ticketId: string, limit: number) =>
    ["messages", userId, ticketId, "list", limit] as const,
};
