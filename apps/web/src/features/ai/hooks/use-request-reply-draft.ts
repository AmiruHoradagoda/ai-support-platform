"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { requestReplyDraft } from "../api/ai.api";
import { aiKeys } from "../query-keys";

export function useRequestReplyDraft(userId: string, ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => requestReplyDraft(ticketId),

    retry: false,

    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: aiKeys.jobs(userId, ticketId),
      });
    },
  });
}
