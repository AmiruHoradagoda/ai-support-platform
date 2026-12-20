"use client";

import { useQuery } from "@tanstack/react-query";

import { getTicketDetails } from "../api/tickets.api";
import { ticketKeys } from "../query-keys";

export function useTicketDetails(userId: string | undefined, ticketId: string) {
  return useQuery({
    queryKey: ticketKeys.detail(userId ?? "anonymous", ticketId),

    queryFn: ({ signal }) => getTicketDetails(ticketId, signal),

    enabled: Boolean(userId && ticketId),
  });
}
