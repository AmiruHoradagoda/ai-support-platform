"use client";

import { useAiSuggestions } from "../hooks/use-ai-suggestions";
import { TriageSuggestionCard } from "./triage-suggestion-card";

type Props = {
  userId: string;
  ticketId: string;
  canReview: boolean;
};

export function AiTriagePanel({ userId, ticketId, canReview }: Props) {
  const { data, isPending, isError, error } = useAiSuggestions(
    userId,
    ticketId,
    "TRIAGE",
  );

  if (isPending) {
    return <p>Loading triage suggestions...</p>;
  }

  if (isError) {
    return <p className="text-danger">{error.message}</p>;
  }

  if (data.data.length === 0) {
    return (
      <p className="rounded-md border border-border p-4 text-sm text-muted">
        No AI triage suggestion available yet.
      </p>
    );
  }

  return (
    <section className="space-y-4">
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
