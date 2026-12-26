"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createAgent } from "../api/staff.api";
import { staffKeys } from "../query-keys";

export function useCreateAgent(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAgent,

    retry: false,
    gcTime: 0,

    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: staffKeys.agents(userId),
      });
    },
  });
}
