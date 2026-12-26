"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";

import {
  replyDraftOutputSchema,
  type ReplyDraftOutput,
} from "../schemas/ai-output.schema";

import { useReviewAiSuggestion } from "../hooks/use-review-ai-suggestion";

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

  return (
    <div className="space-y-3">
      {!editing ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={mutation.isPending}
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
            variant="secondary"
            disabled={mutation.isPending}
            onClick={() => setEditing(true)}
          >
            Edit
          </Button>

          <Button
            type="button"
            variant="danger"
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate({
                action: "reject",
                suggestionId,
              })
            }
          >
            Reject
          </Button>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={form.handleSubmit((input) => {
            if (mutation.isPending) return;

            mutation.mutate({
              action: "edit-reply-draft",
              suggestionId,
              input,
            });
          })}
        >
          <label
            htmlFor={`draft-${suggestionId}`}
            className="block text-sm font-medium"
          >
            Edit reply draft
          </label>

          <textarea
            id={`draft-${suggestionId}`}
            {...form.register("draft")}
            disabled={mutation.isPending}
            maxLength={4000}
            rows={6}
            className="w-full rounded-md border border-border bg-surface p-3"
          />

          {form.formState.errors.draft && (
            <p className="text-sm text-danger">
              {form.formState.errors.draft.message}
            </p>
          )}

          <div className="flex gap-2">
            <Button type="submit" disabled={mutation.isPending}>
              Approve Edited Reply
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={mutation.isPending}
              onClick={() => {
                form.reset(result);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {mutation.isPending && (
        <p className="text-sm text-muted">Saving review...</p>
      )}

      {mutation.isError && (
        <p role="alert" className="text-sm text-danger">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
