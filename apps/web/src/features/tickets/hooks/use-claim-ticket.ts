"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { claimTicket } from "../api/tickets.api";
import { ticketKeys } from "../query-keys";

export function useClaimTicket(userId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: claimTicket,

    onSettled: async (_data, _error, ticketId) => {
      if (!userId) return;

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ticketKeys.queues(userId),
        }),

        queryClient.invalidateQueries({
          queryKey: ticketKeys.detail(userId, ticketId),
        }),

        queryClient.invalidateQueries({
          queryKey: ticketKeys.activities(userId, ticketId),
        }),
      ]);
    },
  });
}
