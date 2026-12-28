"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Alert,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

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
    <Stack spacing={1.5}>
      {!editing ? (
        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
          <Button
            variant="contained"
            size="small"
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
            variant="outlined"
            size="small"
            disabled={mutation.isPending}
            onClick={() => setEditing(true)}
          >
            Edit
          </Button>

          <Button
            variant="text"
            color="error"
            size="small"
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
        </Stack>
      ) : (
        <Stack
          component="form"
          spacing={2}
          onSubmit={form.handleSubmit((input) => {
            if (mutation.isPending) return;

            mutation.mutate({
              action: "edit-triage",
              suggestionId,
              input,
            });
          })}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Edit triage suggestion
          </Typography>

          <Controller
            name="summary"
            control={form.control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                label="Summary"
                multiline
                minRows={3}
                maxRows={6}
                fullWidth
                disabled={mutation.isPending}
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message}
                slotProps={{
                  htmlInput: {
                    maxLength: 500,
                  },
                }}
              />
            )}
          />

          <Controller
            name="category"
            control={form.control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                select
                fullWidth
                label="Category"
                disabled={mutation.isPending}
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message}
              >
                {TICKET_CATEGORIES.map((category) => (
                  <MenuItem key={category} value={category}>
                    {category.replace(/_/g, " ")}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          <Controller
            name="priority"
            control={form.control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <TextField
                {...field}
                inputRef={ref}
                select
                fullWidth
                label="Priority"
                disabled={mutation.isPending}
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message}
              >
                {TICKET_PRIORITIES.map((priority) => (
                  <MenuItem key={priority} value={priority}>
                    {priority}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
            <Button
              type="submit"
              variant="contained"
              size="small"
              disabled={mutation.isPending}
            >
              Approve edited result
            </Button>

            <Button
              type="button"
              variant="outlined"
              size="small"
              disabled={mutation.isPending}
              onClick={() => {
                form.reset(result);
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
