"use client";

import { useQuery } from "@tanstack/react-query";

import { listTicketActivities } from "../api/tickets.api";
import { ticketKeys } from "../query-keys";

export function useTicketActivities(
  userId: string,
  ticketId: string,
  page: number,
  limit: number,
) {
  return useQuery({
    queryKey: ticketKeys.activityPage(userId, ticketId, page, limit),

    queryFn: ({ signal }) =>
      listTicketActivities(ticketId, page, limit, signal),

    enabled: Boolean(userId && ticketId),
  });
}
