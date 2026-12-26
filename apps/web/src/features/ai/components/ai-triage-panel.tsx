"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import { useAiSuggestions } from "../hooks/use-ai-suggestions";
import { TriageSuggestionCard } from "./triage-suggestion-card";

type Props = {
  userId: string;
  ticketId: string;
  canReview: boolean;
};

export function AiTriagePanel({ userId, ticketId, canReview }: Props) {
  const { data, isPending, isError, error, refetch } = useAiSuggestions(
    userId,
    ticketId,
    "TRIAGE",
  );

  if (isPending) {
    return <LoadingState message="Loading triage suggestions..." />;
  }

  if (isError && !data) {
    return (
      <ErrorState message={error.message} onRetry={() => void refetch()} />
    );
  }

  if (data.data.length === 0) {
    return (
      <>
        {isError && (
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        )}
        <EmptyState
          title="No AI triage suggestion available yet"
          description="Suggestions will appear after a triage job completes."
        />
      </>
    );
  }

  return (
    <section className="space-y-4">
      {isError && (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      )}
      {data.data.map((suggestion) => (
        <TriageSuggestionCard
          key={suggestion.id}
          suggestion={suggestion}
          userId={userId}
          ticketId={ticketId}
          canReview={canReview}
        />
      ))}
    </section>
  );
}
