"use client";

import { useState } from "react";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Alert, Button, Stack, TextField, Typography } from "@mui/material";

import {
  replyDraftOutputSchema,
  type ReplyDraftOutput,
} from "../schemas/ai-output.schema";

import { useReviewAiSuggestion } from "../hooks/use-review-ai-suggestion";

const MAX_DRAFT_LENGTH = 4000;

type Props = {
  userId: string;
  ticketId: string;
  suggestionId: string;
  result: ReplyDraftOutput;
};

export function ReplyReviewActions({
  userId,
  ticketId,
  suggestionId,
  result,
}: Props) {
  const [editing, setEditing] = useState(false);

  const mutation = useReviewAiSuggestion(userId, ticketId);

  const form = useForm<ReplyDraftOutput>({
    resolver: zodResolver(replyDraftOutputSchema),
    defaultValues: result,
  });

  const actionsDisabled = mutation.isPending || mutation.isSuccess;

  return (
    <Stack spacing={1.5}>
      {!editing ? (
        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
          <Button
            type="button"
            variant="contained"
            size="small"
            disabled={actionsDisabled}
            onClick={() =>
              mutation.mutate({
                action: "accept",
                suggestionId,
              })
            }
          >
            Accept
          </Button>

          <Button
            type="button"
            variant="outlined"
            size="small"
            disabled={actionsDisabled}
            onClick={() => {
              mutation.reset();
              setEditing(true);
            }}
          >
            Edit
          </Button>

          <Button
            type="button"
            variant="text"
            color="error"
            size="small"
            disabled={actionsDisabled}
            onClick={() =>
              mutation.mutate({
                action: "reject",
                suggestionId,
              })
            }
          >
            Reject
          </Button>
        </Stack>
      ) : (
        <Stack
          component="form"
          spacing={1.5}
          onSubmit={form.handleSubmit((input) => {
            if (actionsDisabled) return;

            mutation.mutate({
              action: "edit-reply-draft",
              suggestionId,
              input,
            });
          })}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Edit reply draft
          </Typography>

          <Controller
            name="draft"
            control={form.control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                fullWidth
                multiline
                minRows={5}
                maxRows={12}
                disabled={actionsDisabled}
                error={Boolean(fieldState.error)}
                helperText={
                  fieldState.error?.message ??
                  `${field.value.length} / ${MAX_DRAFT_LENGTH}`
                }
                slotProps={{
                  htmlInput: {
                    maxLength: MAX_DRAFT_LENGTH,
                    "aria-label": "Edit reply draft",
                  },
                }}
              />
            )}
          />

          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
            <Button
              type="submit"
              variant="contained"
              size="small"
              disabled={actionsDisabled}
            >
              Approve edited reply
            </Button>

            <Button
              type="button"
              variant="outlined"
              size="small"
              disabled={actionsDisabled}
              onClick={() => {
                form.reset(result);
                mutation.reset();
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </Stack>
        </Stack>
      )}

      {mutation.isPending && (
        <Typography variant="caption" color="text.secondary" role="status">
          Saving review...
        </Typography>
      )}

      {mutation.isError && (
        <Alert severity="error">{mutation.error.message}</Alert>
      )}
    </Stack>
  );
}
