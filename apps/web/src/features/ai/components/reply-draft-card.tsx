import { Alert, Box, Divider, Stack, Typography } from "@mui/material";

import type { AiSuggestion } from "../types";

import { replyDraftOutputSchema } from "../schemas/ai-output.schema";

import { AiReviewStatusBadge } from "./ai-review-status-badge";
import { ReplyReviewActions } from "./reply-review-actions";
import { SendApprovedReplyAction } from "./send-approved-reply-action";

type Props = {
  suggestion: AiSuggestion;
  userId: string;
  ticketId: string;
  canManage: boolean;
};

export function ReplyDraftCard({
  suggestion,
  userId,
  ticketId,
  canManage,
}: Props) {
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

  const isUnchanged =
    isApproved &&
    original.success &&
    reviewed.success &&
    original.data.draft === reviewed.data.draft;

  return (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      {/* Draft metadata */}
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Reply draft
        </Typography>

        <AiReviewStatusBadge status={suggestion.reviewStatus} />
      </Stack>

      <Typography
        component="time"
        dateTime={suggestion.createdAt}
        variant="caption"
        color="text.secondary"
      >
        {new Date(suggestion.createdAt).toLocaleString()}
      </Typography>

      {/* Original draft */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 500 }}
      >
        {isUnchanged ? "Approved reply (unchanged)" : "Original AI draft"}
      </Typography>

      {original.success ? (
        <ReplyText body={original.data.draft} />
      ) : (
        <Alert severity="error">Invalid AI reply draft.</Alert>
      )}

      {/* Reviewed draft */}
      {isApproved && !isUnchanged && (
        <>
          <Divider />

          <Typography
            variant="caption"
            color="success.main"
            sx={{ fontWeight: 600 }}
          >
            Reviewed reply
          </Typography>

          {reviewed.success ? (
            <ReplyText body={reviewed.data.draft} />
          ) : (
            <Alert severity="error">Invalid reviewed reply.</Alert>
          )}
        </>
      )}

      {/* Review actions */}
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

      {/* Send approved reply */}
      {canSend && reviewed.success && (
        <SendApprovedReplyAction
          userId={userId}
          ticketId={ticketId}
          suggestionId={suggestion.id}
          reply={reviewed.data.draft}
        />
      )}

      {/* Delivery status */}
      {suggestion.sentMessage && (
        <Stack spacing={0.5}>
          <Typography
            variant="caption"
            color="success.main"
            sx={{ fontWeight: 600 }}
          >
            Sent to customer
          </Typography>

          <Typography variant="caption" color="text.secondary">
            {new Date(suggestion.sentMessage.createdAt).toLocaleString()}
          </Typography>
        </Stack>
      )}
    </Stack>
  );
}

function ReplyText({ body }: { body: string }) {
  return (
    <Box
      sx={{
        bgcolor: "background.default",
        borderRadius: 1,
        p: 1.5,
      }}
    >
      <Typography
        variant="body2"
        sx={{
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          lineHeight: 1.7,
        }}
      >
        {body}
      </Typography>
    </Box>
  );
}
