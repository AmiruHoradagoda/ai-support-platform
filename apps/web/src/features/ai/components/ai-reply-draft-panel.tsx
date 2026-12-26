"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { useAiJobs } from "../hooks/use-ai-jobs";
import { useAiSuggestions } from "../hooks/use-ai-suggestions";
import { useRequestReplyDraft } from "../hooks/use-request-reply-draft";

import { ReplyDraftCard } from "./reply-draft-card";

type Props = {
  userId: string;
  ticketId: string;
  canManage: boolean;
};

export function AiReplyDraftPanel({ userId, ticketId, canManage }: Props) {
  const [page, setPage] = useState(1);

  const jobsQuery = useAiJobs(userId, ticketId);

  const suggestionsQuery = useAiSuggestions(
    userId,
    ticketId,
    "REPLY_DRAFT",
    page,
  );

  const requestMutation = useRequestReplyDraft(userId, ticketId);

  const hasActiveDraftJob =
    jobsQuery.data?.data.some(
      (job) =>
        job.type === "REPLY_DRAFT" &&
        (job.status === "QUEUED" || job.status === "RUNNING"),
    ) ?? false;

  const canGenerate =
    canManage &&
    jobsQuery.isSuccess &&
    !hasActiveDraftJob &&
    !requestMutation.isPending;

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">AI Reply Assistant</h2>

      {canManage && (
        <Button
          disabled={!canGenerate}
          onClick={() => {
            setPage(1);
            requestMutation.mutate();
          }}
        >
          {requestMutation.isPending
            ? "Requesting..."
            : hasActiveDraftJob
              ? "Generating Reply..."
              : "Generate Reply Draft"}
        </Button>
      )}

      {jobsQuery.isError && (
        <ErrorState
          message="Unable to check AI job status."
          onRetry={() => void jobsQuery.refetch()}
        />
      )}

      {requestMutation.isError && (
        <p role="alert" className="text-sm text-danger">
          {requestMutation.error.message}
        </p>
      )}

      {suggestionsQuery.isPending && (
        <LoadingState message="Loading reply drafts..." />
      )}

      {suggestionsQuery.isError && (
        <ErrorState
          message={suggestionsQuery.error.message}
          onRetry={() => void suggestionsQuery.refetch()}
        />
      )}

      {suggestionsQuery.data?.data.length === 0 && (
        <EmptyState
          title="No reply drafts available yet"
          description="Generate a reply draft to see suggestions here."
        />
      )}

      {suggestionsQuery.data?.data.map((suggestion) => (
        <ReplyDraftCard
          key={suggestion.id}
          suggestion={suggestion}
          userId={userId}
          ticketId={ticketId}
          canManage={canManage}
        />
      ))}

      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>

        <span className="text-sm text-muted">Page {page}</span>

        <Button
          variant="secondary"
          disabled={!suggestionsQuery.data?.meta.hasMore}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </section>
  );
}
