"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { assignTicket } from "../api/tickets.api";
import { ticketKeys } from "../query-keys";

export function useAssignTicket(userId: string, ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (agentId: string) => assignTicket(ticketId, agentId),

    retry: false,

    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: ticketKeys.all(userId),
      });
    },
  });
}
