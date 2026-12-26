"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { sendApprovedReply } from "../api/ai.api";
import { aiKeys } from "../query-keys";

import { messageKeys } from "@/features/messages/query-keys";
import { ticketKeys } from "@/features/tickets/query-keys";

export function useSendApprovedReply(userId: string, ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: sendApprovedReply,

    retry: false,

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: aiKeys.suggestions(userId, ticketId),
        }),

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
