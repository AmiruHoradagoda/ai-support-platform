"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";

import { TICKET_CATEGORIES, TICKET_PRIORITIES } from "@/features/tickets/types";

import {
  triageOutputSchema,
  type TriageOutput,
} from "../schemas/ai-output.schema";

import { useReviewAiSuggestion } from "../hooks/use-review-ai-suggestion";

type Props = {
  userId: string;
  ticketId: string;
  suggestionId: string;
  result: TriageOutput;
};

export function TriageReviewActions({
  userId,
  ticketId,
  suggestionId,
  result,
}: Props) {
  const [editing, setEditing] = useState(false);

  const mutation = useReviewAiSuggestion(userId, ticketId);

  const form = useForm<TriageOutput>({
    resolver: zodResolver(triageOutputSchema),
    defaultValues: result,
  });

  return (
    <div className="space-y-4">
      {!editing ? (
        <div className="flex flex-wrap gap-2">
          <Button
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
            variant="secondary"
            disabled={mutation.isPending}
            onClick={() => setEditing(true)}
          >
            Edit
          </Button>

          <Button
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
          onSubmit={form.handleSubmit((input) =>
            mutation.mutate({
              action: "edit-triage",
              suggestionId,
              input,
            }),
          )}
        >
          <fieldset disabled={mutation.isPending} className="space-y-3">
            <label className="block text-sm font-medium">
              Summary
              <textarea
                {...form.register("summary")}
                rows={4}
                maxLength={500}
                className="mt-1 w-full rounded-md border border-border p-2"
              />
            </label>

            <p className="text-xs text-danger">
              {form.formState.errors.summary?.message}
            </p>

            <label className="block text-sm font-medium">
              Category
              <select
                {...form.register("category")}
                className="mt-1 w-full rounded-md border border-border p-2"
              >
                {TICKET_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium">
              Priority
              <select
                {...form.register("priority")}
                className="mt-1 w-full rounded-md border border-border p-2"
              >
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex gap-2">
              <Button type="submit">Approve Edited Result</Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  form.reset(result);
                  setEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </fieldset>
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
