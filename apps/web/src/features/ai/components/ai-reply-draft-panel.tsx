"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { useAiJobs } from "../hooks/use-ai-jobs";
import { useAiSuggestions } from "../hooks/use-ai-suggestions";
import { useRequestReplyDraft } from "../hooks/use-request-reply-draft";

import { ReplyDraftCard } from "./reply-draft-card";

type Props = {
  userId: string;
  ticketId: string;
  canManage: boolean;
  showGenerate?: boolean;
};

export function AiReplyDraftPanel({
  userId,
  ticketId,
  canManage,
  showGenerate = true,
}: Props) {
  const [page, setPage] = useState(1);

  const jobsQuery = useAiJobs(userId, ticketId);

  const suggestionsQuery = useAiSuggestions(
    userId,
    ticketId,
    "REPLY_DRAFT",
    page,
  );

  const requestMutation = useRequestReplyDraft(userId, ticketId);

  const hasActiveDraftJob =
    jobsQuery.data?.data.some(
      (job) =>
        job.type === "REPLY_DRAFT" &&
        (job.status === "QUEUED" || job.status === "RUNNING"),
    ) ?? false;

  const canGenerate =
    canManage &&
    jobsQuery.isSuccess &&
    !hasActiveDraftJob &&
    !requestMutation.isPending;

  const isGenerating = requestMutation.isPending || hasActiveDraftJob;

  const suggestions = suggestionsQuery.data?.data ?? [];

  return (
    <Paper variant="outlined">
      {/* Header */}
      <Stack spacing={1.5} sx={{ p: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Reply assistant
        </Typography>

        <Typography variant="body2" color="text.secondary">
          Review generated drafts before sending them to the customer.
        </Typography>

        {showGenerate && canManage && (
          <Button
            variant="contained"
            size="small"
            fullWidth
            disabled={!canGenerate}
            startIcon={
              isGenerating ? (
                <CircularProgress size={14} color="inherit" />
              ) : undefined
            }
            onClick={() => {
              if (!canGenerate) return;

              setPage(1);
              requestMutation.mutate();
            }}
          >
            {requestMutation.isPending
              ? "Requesting..."
              : hasActiveDraftJob
                ? "Generating reply..."
                : "Generate draft"}
          </Button>
        )}

        {jobsQuery.isError && (
          <Alert severity="error">
            Unable to check AI job status.
            <Button
              size="small"
              disabled={jobsQuery.isFetching}
              onClick={() => void jobsQuery.refetch()}
            >
              Retry
            </Button>
          </Alert>
        )}

        {requestMutation.isError && (
          <Alert severity="error">{requestMutation.error.message}</Alert>
        )}
      </Stack>

      <Divider />

      {/* Draft history */}
      {suggestionsQuery.isPending && (
        <Stack
          direction="row"
          spacing={1.5}
          role="status"
          sx={{ p: 2, alignItems: "center" }}
        >
          <CircularProgress size={16} />

          <Typography variant="body2" color="text.secondary">
            Loading reply drafts...
          </Typography>
        </Stack>
      )}

      {suggestionsQuery.isError && (
        <Box sx={{ p: 2 }}>
          <Alert severity="error">
            {suggestionsQuery.error.message}

            <Button
              size="small"
              disabled={suggestionsQuery.isFetching}
              onClick={() => void suggestionsQuery.refetch()}
            >
              Retry
            </Button>
          </Alert>
        </Box>
      )}

      {suggestionsQuery.isSuccess && suggestions.length === 0 && (
        <Box sx={{ p: 3, textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            No reply drafts available yet.
          </Typography>
        </Box>
      )}

      <Stack divider={<Divider flexItem />}>
        {suggestions.map((suggestion) => (
          <ReplyDraftCard
            key={suggestion.id}
            suggestion={suggestion}
            userId={userId}
            ticketId={ticketId}
            canManage={canManage && suggestionsQuery.isSuccess}
          />
        ))}
      </Stack>

      {/* Pagination */}
      {(page > 1 || suggestionsQuery.data?.meta.hasMore) && (
        <>
          <Divider />

          <Stack
            direction="row"
            sx={{
              p: 1.5,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Button
              size="small"
              disabled={page <= 1}
              onClick={() => setPage((prev) => prev - 1)}
            >
              Previous
            </Button>

            <Typography variant="caption" color="text.secondary">
              Page {page}
            </Typography>

            <Button
              size="small"
              disabled={
                suggestionsQuery.isFetching ||
                !suggestionsQuery.data?.meta.hasMore
              }
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </Stack>
        </>
      )}
    </Paper>
  );
}
