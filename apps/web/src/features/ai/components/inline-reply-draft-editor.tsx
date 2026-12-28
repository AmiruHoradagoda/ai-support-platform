"use client";

import { useState } from "react";

import {
  Alert,
  Button,
  Chip,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import type { AiSuggestion } from "../types";
import { replyDraftOutputSchema } from "../schemas/ai-output.schema";
import { useReviewAiSuggestion } from "../hooks/use-review-ai-suggestion";
import { useSendApprovedReply } from "../hooks/use-send-approved-reply";

type Props = {
  suggestion: AiSuggestion;
  userId: string;
  ticketId: string;
  canManage: boolean;
};

export function InlineReplyDraftEditor({
  suggestion,
  userId,
  ticketId,
  canManage,
}: Props) {
  const original = replyDraftOutputSchema.safeParse(
    suggestion.structuredResult,
  );

  const originalDraft = original.success ? original.data.draft : "";

  const [draft, setDraft] = useState(originalDraft);
  const [submitting, setSubmitting] = useState(false);

  const reviewMutation = useReviewAiSuggestion(userId, ticketId);

  const sendMutation = useSendApprovedReply(userId, ticketId);

  const reviewStatus =
    suggestion.reviewStatus === "PENDING"
      ? (reviewMutation.data?.reviewStatus ?? suggestion.reviewStatus)
      : suggestion.reviewStatus;

  const reviewed = replyDraftOutputSchema.safeParse(
    suggestion.reviewedResult ?? reviewMutation.data?.reviewedResult,
  );

  const isPendingReview = reviewStatus === "PENDING";

  const isApproved = reviewStatus === "ACCEPTED" || reviewStatus === "EDITED";

  const isSent = Boolean(suggestion.sentMessage) || sendMutation.isSuccess;

  const isBusy =
    submitting || reviewMutation.isPending || sendMutation.isPending;

  const parsedDraft = replyDraftOutputSchema.safeParse({
    draft,
  });

  const isModified = draft.trim() !== originalDraft;

  const canSubmit =
    canManage &&
    !isBusy &&
    !isSent &&
    ((isPendingReview && parsedDraft.success) ||
      (isApproved && reviewed.success));

  async function approveAndSend() {
    if (!canSubmit) return;

    setSubmitting(true);

    try {
      if (isPendingReview) {
        if (!parsedDraft.success) return;

        if (original.success && !isModified) {
          await reviewMutation.mutateAsync({
            action: "accept",
            suggestionId: suggestion.id,
          });
        } else {
          await reviewMutation.mutateAsync({
            action: "edit-reply-draft",
            suggestionId: suggestion.id,
            input: parsedDraft.data,
          });
        }
      }

      await sendMutation.mutateAsync(suggestion.id);
    } catch {
      // Mutation hooks expose errors to the UI.
    } finally {
      setSubmitting(false);
    }
  }
  function rejectDraft() {
    if (!canManage || isBusy || !isPendingReview || isSent) {
      return;
    }

    reviewMutation.mutate({
      action: "reject",
      suggestionId: suggestion.id,
    });
  }
  if (isSent) {
    return <Alert severity="success">AI reply sent to customer.</Alert>;
  }

  if (reviewStatus === "REJECTED") {
    return (
      <Typography variant="body2" color="text.secondary">
        Draft rejected.
      </Typography>
    );
  }

  return (
    <Stack spacing={1.5}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography variant="subtitle2">AI Suggested Reply</Typography>

        <Chip
          size="small"
          label={isApproved ? "Approved" : "Pending review"}
          color={isApproved ? "success" : "warning"}
          variant="outlined"
        />
      </Stack>

      <TextField
        multiline
        minRows={3}
        maxRows={6}
        fullWidth
        size="small"
        value={
          isApproved ? (reviewed.success ? reviewed.data.draft : "") : draft
        }
        onChange={(event) => setDraft(event.target.value)}
        disabled={isBusy}
        slotProps={{
          htmlInput: {
            maxLength: 4000,
            readOnly: !isPendingReview || !canManage,
            "aria-label": "AI suggested reply",
          },
        }}
      />

      <Stack direction="row" sx={{ justifyContent: "space-between" }}>
        <Typography variant="caption" color="text.secondary">
          {isApproved && reviewed.success
            ? reviewed.data.draft.length
            : draft.length}{" "}
          / 4000
        </Typography>

        {isPendingReview && isModified && (
          <Typography variant="caption" color="text.secondary">
            Modified
          </Typography>
        )}
      </Stack>

      {isApproved && !reviewed.success && (
        <Alert severity="error">Invalid approved reply.</Alert>
      )}

      {reviewMutation.isError && (
        <Alert severity="error">{reviewMutation.error.message}</Alert>
      )}

      {sendMutation.isError && (
        <Alert severity="error">
          Could not confirm reply delivery.
          {` ${sendMutation.error.message}`}
        </Alert>
      )}

      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", flexWrap: "wrap" }}
      >
        {canManage && isPendingReview && (
          <Button
            size="small"
            color="error"
            disabled={isBusy}
            onClick={rejectDraft}
          >
            Reject
          </Button>
        )}

        <Stack direction="row" spacing={1} sx={{ ml: "auto" }}>
          {canManage && isPendingReview && (
            <Button
              size="small"
              disabled={isBusy || !isModified}
              onClick={() => setDraft(originalDraft)}
            >
              Reset
            </Button>
          )}

          <Button
            size="small"
            variant="contained"
            disabled={!canSubmit}
            onClick={approveAndSend}
          >
            {isBusy
              ? "Processing..."
              : isApproved
                ? "Send approved reply"
                : "Approve & Send"}
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}
