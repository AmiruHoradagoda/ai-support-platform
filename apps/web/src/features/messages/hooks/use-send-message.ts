"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { sendMessage } from "../api/messages.api";
import { messageKeys } from "../query-keys";
import { ticketKeys } from "@/features/tickets/query-keys";

import type { SendMessageInput } from "../types";

export function useSendMessage(userId: string, ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SendMessageInput) => sendMessage(ticketId, input),

    retry: false,

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: messageKeys.ticket(userId, ticketId),
        }),

        queryClient.invalidateQueries({
          queryKey: ticketKeys.activities(userId, ticketId),
        }),
      ]);
    },
  });
}
