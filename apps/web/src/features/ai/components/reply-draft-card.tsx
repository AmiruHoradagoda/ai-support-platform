import type { AiSuggestion } from "../types";

import { replyDraftOutputSchema } from "../schemas/ai-output.schema";

import { AiReviewStatusBadge } from "./ai-review-status-badge";
import { ReplyReviewActions } from "./reply-review-actions";
import { SendApprovedReplyAction } from "./send-approved-reply-action";

export function ReplyDraftCard({
  suggestion,
  userId,
  ticketId,
  canManage,
}: {
  suggestion: AiSuggestion;
  userId: string;
  ticketId: string;
  canManage: boolean;
}) {
  const original = replyDraftOutputSchema.safeParse(
    suggestion.structuredResult,
  );

  const reviewed = replyDraftOutputSchema.safeParse(suggestion.reviewedResult);

  const isApproved =
    suggestion.reviewStatus === "ACCEPTED" ||
    suggestion.reviewStatus === "EDITED";
  const canSend =
    canManage &&
    isApproved &&
    reviewed.success &&
    suggestion.sentMessage === null;
  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">AI Reply Draft</h3>

        <AiReviewStatusBadge status={suggestion.reviewStatus} />
      </div>

      <p className="text-xs text-muted">
        {new Date(suggestion.createdAt).toLocaleString()}
      </p>

      {original.success ? (
        <p className="whitespace-pre-wrap rounded-md bg-background p-3 text-sm">
          {original.data.draft}
        </p>
      ) : (
        <p className="text-sm text-danger">Invalid AI reply draft.</p>
      )}

      {isApproved && (
        <>
          <h4 className="text-sm font-medium">Reviewed Reply</h4>

          {reviewed.success ? (
            <p className="whitespace-pre-wrap text-sm">{reviewed.data.draft}</p>
          ) : (
            <p className="text-sm text-danger">Invalid reviewed reply.</p>
          )}
        </>
      )}

      {suggestion.sentMessage && (
        <p className="text-sm text-green-600">Reply sent to customer.</p>
      )}
      {canManage &&
        suggestion.reviewStatus === "PENDING" &&
        original.success && (
          <ReplyReviewActions
            userId={userId}
            ticketId={ticketId}
            suggestionId={suggestion.id}
            result={original.data}
          />
        )}
      {canSend && (
        <SendApprovedReplyAction
          userId={userId}
          ticketId={ticketId}
          suggestionId={suggestion.id}
        />
      )}
    </div>
  );
}
