"use client";

import { useQuery } from "@tanstack/react-query";

import { listMyTickets } from "../api/tickets.api";
import { ticketKeys } from "../query-keys";
import type { TicketListParams } from "../types";

export function useMyTickets(
  userId: string | undefined,
  params: TicketListParams,
) {
  return useQuery({
    queryKey: ticketKeys.myList(userId ?? "anonymous", params),

    queryFn: ({ signal }) => listMyTickets(params, signal),

    enabled: Boolean(userId),
  });
}
