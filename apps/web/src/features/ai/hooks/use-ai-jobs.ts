"use client";

import { useEffect } from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { listAiJobs } from "../api/ai.api";
import { aiKeys } from "../query-keys";

const params = {
  page: 1,
  limit: 20,
};

export function useAiJobs(userId: string, ticketId: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: aiKeys.jobList(userId, ticketId, params),

    queryFn: ({ signal }) => listAiJobs(ticketId, params, signal),

    enabled: Boolean(userId && ticketId),

    staleTime: 0,

    refetchInterval: (query) => {
      if (query.state.status === "error") {
        return false;
      }

      const hasActiveJobs = query.state.data?.data.some(
        (job) => job.status === "QUEUED" || job.status === "RUNNING",
      );

      return hasActiveJobs ? 2000 : false;
    },
  });

  const completedJobs =
    query.data?.data
      .filter((job) => job.status === "SUCCEEDED")
      .map((job) => `${job.id}:${job.execution}`)
      .join("|") ?? "";
  // after AI job complete invalidate the cache
  useEffect(() => {
    if (!completedJobs) return;

    void queryClient.invalidateQueries({
      queryKey: aiKeys.suggestions(userId, ticketId),
    });
  }, [completedJobs, userId, ticketId, queryClient]);

  return query;
}
