"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getAiJobDetails } from "../api/ai.api";
import { aiKeys } from "../query-keys";

export function useAiJobDetails(
  userId: string,
  ticketId: string,
  jobId: string | null,
) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...aiKeys.jobs(userId, ticketId), "detail", jobId],

    queryFn: ({ signal }) => {
      if (!jobId) {
        throw new Error("AI job ID is required");
      }

      return getAiJobDetails(jobId, signal);
    },

    enabled: Boolean(userId && ticketId && jobId),

    refetchInterval: (query) => {
      if (query.state.status === "error") return false;

      const status = query.state.data?.status;

      return status === "QUEUED" || status === "RUNNING" ? 2000 : false;
    },
  });

  const status = query.data?.status;
  const execution = query.data?.execution;

  useEffect(() => {
    if (status !== "SUCCEEDED") return;

    void queryClient.invalidateQueries({
      queryKey: aiKeys.suggestions(userId, ticketId),
    });
  }, [status, execution, jobId, userId, ticketId, queryClient]);

  return query;
}
