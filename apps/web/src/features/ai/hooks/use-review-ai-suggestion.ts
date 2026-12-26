"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  acceptAiSuggestion,
  rejectAiSuggestion,
  editTriageSuggestion,
  editReplyDraft,
} from "../api/ai.api";

import type {
  TriageOutput,
  ReplyDraftOutput,
} from "../schemas/ai-output.schema";

import { aiKeys } from "../query-keys";
import { ticketKeys } from "@/features/tickets/query-keys";

type ReviewInput =
  | {
      action: "accept" | "reject";
      suggestionId: string;
    }
  | {
      action: "edit-triage";
      suggestionId: string;
      input: TriageOutput;
    }
  | {
      action: "edit-reply-draft";
      suggestionId: string;
      input: ReplyDraftOutput;
    };

export function useReviewAiSuggestion(userId: string, ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (review: ReviewInput) => {
      switch (review.action) {
        case "accept":
          return acceptAiSuggestion(review.suggestionId);

        case "reject":
          return rejectAiSuggestion(review.suggestionId);

        case "edit-triage":
          return editTriageSuggestion(review.suggestionId, review.input);

        case "edit-reply-draft":
          return editReplyDraft(review.suggestionId, review.input);
      }
    },

    retry: false,

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: aiKeys.ticket(userId, ticketId),
        }),

        queryClient.invalidateQueries({
          queryKey: ticketKeys.all(userId),
        }),
      ]);
    },
  });
}
