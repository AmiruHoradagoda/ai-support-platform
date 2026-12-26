"use client";

import { useQuery } from "@tanstack/react-query";

import { listAiSuggestions } from "../api/ai.api";
import { aiKeys } from "../query-keys";
import type { AiJobType } from "../types";

export function useAiSuggestions(
  userId: string,
  ticketId: string,
  type: AiJobType,
  page = 1,
) {
  const params = {
    page,
    limit: 20,
    type,
  };

  return useQuery({
    queryKey: aiKeys.suggestionList(userId, ticketId, params),

    queryFn: ({ signal }) => listAiSuggestions(ticketId, params, signal),

    enabled: Boolean(userId && ticketId),
  });
}
