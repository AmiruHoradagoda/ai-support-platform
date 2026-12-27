"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateTicketClassification } from "../api/tickets.api";
import { ticketKeys } from "../query-keys";
import type { UpdateTicketClassificationInput } from "../types";

export function useUpdateTicketClassification(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ticketId,
      input,
    }: {
      ticketId: string;
      input: UpdateTicketClassificationInput;
    }) => updateTicketClassification(ticketId, input),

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
