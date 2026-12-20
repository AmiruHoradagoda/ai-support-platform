"use client";

import { useQuery } from "@tanstack/react-query";
import { listTicketQueue } from "../api/tickets.api";
import { ticketKeys } from "../query-keys";
import type { TicketQueueParams } from "../types";

export function useTicketQueue(
  userId: string | undefined,
  params: TicketQueueParams,
) {
  return useQuery({
    queryKey: ticketKeys.queue(userId ?? "anonymous", params),

    queryFn: ({ signal }) => listTicketQueue(params, signal),

    enabled: Boolean(userId),
  });
}
