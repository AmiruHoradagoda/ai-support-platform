"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateTicketStatus } from "../api/tickets.api";
import { ticketKeys } from "../query-keys";
import type { TicketStatus } from "../types";

export function useUpdateTicketStatus(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ticketId,
      status,
    }: {
      ticketId: string;
      status: TicketStatus;
    }) => updateTicketStatus(ticketId, status),

    onSettled: async (_data, _error, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ticketKeys.activities(userId, variables.ticketId),
        }),
        queryClient.invalidateQueries({
          queryKey: ticketKeys.detail(userId, variables.ticketId),
        }),
        queryClient.invalidateQueries({
          queryKey: ticketKeys.queues(userId),
        }),
      ]);
    },
  });
}
