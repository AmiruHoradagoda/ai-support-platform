"use client";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";

import { MessageComposer } from "./message-composer";

import { useAiJobs } from "@/features/ai/hooks/use-ai-jobs";
import { useAiJobDetails } from "@/features/ai/hooks/use-ai-job-details";
import { useAiSuggestions } from "@/features/ai/hooks/use-ai-suggestions";
import { useRequestReplyDraft } from "@/features/ai/hooks/use-request-reply-draft";

import { InlineReplyDraftEditor } from "@/features/ai/components/inline-reply-draft-editor";
type Props = {
  userId: string;
  ticketId: string;
};

export function ConversationComposer({ userId, ticketId }: Props) {
  const [aiOpen, setAiOpen] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);

  const jobsQuery = useAiJobs(userId, ticketId);
  const jobQuery = useAiJobDetails(userId, ticketId, jobId);

  const suggestionsQuery = useAiSuggestions(userId, ticketId, "REPLY_DRAFT");

  const requestMutation = useRequestReplyDraft(userId, ticketId);

  const activeJob = jobsQuery.data?.data.find(
    (job) =>
      job.type === "REPLY_DRAFT" &&
      (job.status === "QUEUED" || job.status === "RUNNING"),
  );

  const currentJob = jobQuery.data;

  const draft =
    currentJob?.status === "SUCCEEDED"
      ? suggestionsQuery.data?.data.find(
          (suggestion) => suggestion.jobId === jobId,
        )
      : undefined;

  const isGenerating =
    requestMutation.isPending ||
    (jobId !== null &&
      (jobQuery.isPending ||
        currentJob?.status === "QUEUED" ||
        currentJob?.status === "RUNNING"));

  const canGenerate =
    jobsQuery.isSuccess &&
    !activeJob &&
    !isGenerating &&
    (!jobId ||
      (jobQuery.isSuccess &&
        (currentJob?.status === "FAILED" ||
          (currentJob?.status === "SUCCEEDED" &&
            (draft?.reviewStatus === "REJECTED" ||
              Boolean(draft?.sentMessage))))));

  function generateDraft() {
    if (!canGenerate) return;

    setJobId(null);

    requestMutation.mutate(undefined, {
      onSuccess: (result) => {
        setJobId(result.id);
      },
    });
  }

  function openAiComposer() {
    setAiOpen(true);

    if (jobId || requestMutation.isPending) return;

    if (activeJob) {
      setJobId(activeJob.id);
      return;
    }

    generateDraft();
  }

  function refresh() {
    void jobsQuery.refetch();
    void suggestionsQuery.refetch();

    if (jobId) {
      void jobQuery.refetch();
    }
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1}>
        <Button
          type="button"
          size="small"
          variant={!aiOpen ? "contained" : "text"}
          onClick={() => setAiOpen(false)}
        >
          Manual reply
        </Button>

        <Button
          type="button"
          size="small"
          variant={aiOpen ? "contained" : "outlined"}
          onClick={openAiComposer}
        >
          {jobId ? "Open AI draft" : "Draft with AI"}
        </Button>
      </Stack>

      {/* Manual reply */}
      <Box sx={{ display: aiOpen ? "none" : "block" }}>
        <MessageComposer userId={userId} ticketId={ticketId} />
      </Box>

      {/* AI reply */}
      <Stack spacing={2} sx={{ display: aiOpen ? "flex" : "none" }}>
        {isGenerating && (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <CircularProgress size={18} />
            <Typography variant="body2">Generating reply draft...</Typography>
          </Stack>
        )}

        {requestMutation.isError && (
          <Alert severity="error">{requestMutation.error.message}</Alert>
        )}

        {currentJob?.status === "FAILED" && (
          <Alert severity="error">Draft generation failed.</Alert>
        )}

        {(jobsQuery.isError ||
          jobQuery.isError ||
          suggestionsQuery.isError) && (
          <Alert severity="error">Unable to load AI draft information.</Alert>
        )}

        {draft && (
          <InlineReplyDraftEditor
            key={draft.id}
            suggestion={draft}
            userId={userId}
            ticketId={ticketId}
            canManage={jobQuery.isSuccess && suggestionsQuery.isSuccess}
          />
        )}

        {currentJob?.status === "SUCCEEDED" && !draft && (
          <Typography variant="body2" color="text.secondary">
            {suggestionsQuery.isFetching
              ? "Loading generated draft..."
              : "Draft not in recent results. Refresh or open draft history."}
          </Typography>
        )}

        <Stack direction="row" spacing={1}>
          <Button
            type="button"
            size="small"
            disabled={!canGenerate}
            onClick={generateDraft}
          >
            {jobId ? "Generate new draft" : "Generate draft"}
          </Button>

          <Button type="button" size="small" onClick={refresh}>
            Refresh
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}
