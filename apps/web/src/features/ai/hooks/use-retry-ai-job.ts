"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { retryAiJob } from "../api/ai.api";
import { aiKeys } from "../query-keys";

export function useRetryAiJob(userId: string, ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: retryAiJob,

    retry: false,

    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: aiKeys.jobs(userId, ticketId),
      });
    },
  });
}
