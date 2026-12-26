import { apiFetch } from "@/lib/api/client";

import type { SentMessage } from "@/features/messages/types";

import type {
  AiJobListItem,
  AiJobDetails,
  AiSuggestion,
  AiPage,
  AiListParams,
  AiSuggestionListParams,
  AiDraftRequestResult,
  AiJobRetryResult,
  AiReviewResult,
} from "../types";

import type {
  TriageOutput,
  ReplyDraftOutput,
} from "../schemas/ai-output.schema";

export function listAiJobs(
  ticketId: string,
  params: AiListParams = {},
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
  });

  return apiFetch<AiPage<AiJobListItem>>(
    `/tickets/${encodeURIComponent(ticketId)}/ai-jobs?${query}`,
    { signal },
  );
}

export function getAiJobDetails(jobId: string, signal?: AbortSignal) {
  return apiFetch<AiJobDetails>(`/ai-jobs/${encodeURIComponent(jobId)}`, {
    signal,
  });
}

export function listAiSuggestions(
  ticketId: string,
  params: AiSuggestionListParams = {},
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
  });

  if (params.type) {
    query.set("type", params.type);
  }

  return apiFetch<AiPage<AiSuggestion>>(
    `/tickets/${encodeURIComponent(ticketId)}/ai-suggestions?${query}`,
    { signal },
  );
}

export function requestReplyDraft(ticketId: string) {
  return apiFetch<AiDraftRequestResult>(
    `/tickets/${encodeURIComponent(ticketId)}/ai-jobs/reply-draft`,
    {
      method: "POST",
    },
  );
}

export function retryAiJob(jobId: string) {
  return apiFetch<AiJobRetryResult>(
    `/ai-jobs/${encodeURIComponent(jobId)}/retry`,
    {
      method: "POST",
    },
  );
}

export function acceptAiSuggestion(suggestionId: string) {
  return apiFetch<AiReviewResult>(
    `/ai-suggestions/${encodeURIComponent(suggestionId)}/accept`,
    {
      method: "POST",
    },
  );
}

export function rejectAiSuggestion(suggestionId: string) {
  return apiFetch<AiReviewResult>(
    `/ai-suggestions/${encodeURIComponent(suggestionId)}/reject`,
    {
      method: "POST",
    },
  );
}

export function editTriageSuggestion(
  suggestionId: string,
  input: TriageOutput,
) {
  return apiFetch<AiReviewResult>(
    `/ai-suggestions/${encodeURIComponent(suggestionId)}/edit-triage`,
    {
      method: "POST",
      body: input,
    },
  );
}

export function editReplyDraft(suggestionId: string, input: ReplyDraftOutput) {
  return apiFetch<AiReviewResult>(
    `/ai-suggestions/${encodeURIComponent(suggestionId)}/edit-reply-draft`,
    {
      method: "POST",
      body: input,
    },
  );
}

export function sendApprovedReply(suggestionId: string) {
  return apiFetch<SentMessage>(
    `/ai-suggestions/${encodeURIComponent(suggestionId)}/send`,
    {
      method: "POST",
    },
  );
}
