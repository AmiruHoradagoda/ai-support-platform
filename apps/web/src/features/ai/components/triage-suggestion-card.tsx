import type { AiSuggestion } from "../types";

import {
  triageOutputSchema,
  type TriageOutput,
} from "../schemas/ai-output.schema";

import { AiReviewStatusBadge } from "./ai-review-status-badge";
import { TriageReviewActions } from "./triage-review-actions";
export function TriageSuggestionCard({
  suggestion,
  userId,
  ticketId,
  canReview,
}: {
  suggestion: AiSuggestion;
  userId: string;
  ticketId: string;
  canReview: boolean;
}) {
  const original = triageOutputSchema.safeParse(suggestion.structuredResult);

  const reviewed = triageOutputSchema.safeParse(suggestion.reviewedResult);

  const isApproved =
    suggestion.reviewStatus === "ACCEPTED" ||
    suggestion.reviewStatus === "EDITED";

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">AI Triage Suggestion</h3>

        <AiReviewStatusBadge status={suggestion.reviewStatus} />
      </div>

      <p className="text-xs font-medium text-muted">Original AI Result</p>

      {original.success ? (
        <TriageResult result={original.data} />
      ) : (
        <p className="text-sm text-danger">Invalid AI triage result.</p>
      )}

      {isApproved && (
        <>
          <hr className="border-border" />

          <p className="text-xs font-medium text-muted">Reviewed Result</p>

          {reviewed.success ? (
            <TriageResult result={reviewed.data} />
          ) : (
            <p className="text-sm text-danger">Invalid reviewed result.</p>
          )}
        </>
      )}
      {canReview &&
        suggestion.reviewStatus === "PENDING" &&
        original.success && (
          <TriageReviewActions
            userId={userId}
            ticketId={ticketId}
            suggestionId={suggestion.id}
            result={original.data}
          />
        )}
    </div>
  );
}

function TriageResult({ result }: { result: TriageOutput }) {
  return (
    <div className="space-y-3">
      <p className="whitespace-pre-wrap text-sm">{result.summary}</p>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted">Category</p>

          <p className="font-medium">{result.category.replace(/_/g, " ")}</p>
        </div>

        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted">Priority</p>

          <p className="font-medium">{result.priority}</p>
        </div>
      </div>
    </div>
  );
}
