"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { disableAgent } from "../api/staff.api";
import { staffKeys } from "../query-keys";
import { ticketKeys } from "@/features/tickets/query-keys";

export function useDisableAgent(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: disableAgent,

    retry: false,

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: staffKeys.agents(userId),
        }),

        queryClient.invalidateQueries({
          queryKey: ticketKeys.queues(userId),
        }),
      ]);
    },
  });
}
