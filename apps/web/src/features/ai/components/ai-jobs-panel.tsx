"use client";

import { useId } from "react";

import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  Box,
  Stack,
  Typography,
} from "@mui/material";

import { useAiJobs } from "../hooks/use-ai-jobs";
import { AiJobStatusBadge } from "./ai-job-status-badge";
import { RetryAiJobAction } from "./retry-ai-job-action";

type Props = {
  userId: string;
  ticketId: string;
  canManage: boolean;
};

export function AiJobsPanel({ userId, ticketId, canManage }: Props) {
  const id = useId();

  const query = useAiJobs(userId, ticketId);
  const jobs = query.data?.data ?? [];

  const activeCount = jobs.filter(
    (job) => job.status === "QUEUED" || job.status === "RUNNING",
  ).length;

  const failedCount = jobs.filter((job) => job.status === "FAILED").length;

  const hasActiveReplyDraftJob = jobs.some(
    (job) =>
      job.type === "REPLY_DRAFT" &&
      (job.status === "QUEUED" || job.status === "RUNNING"),
  );

  return (
    <Accordion disableGutters elevation={0} variant="outlined">
      <AccordionSummary
        id={`${id}-header`}
        aria-controls={`${id}-content`}
        expandIcon={<span aria-hidden="true">⌄</span>}
      >
        <Stack spacing={0.5}>
          <Typography variant="subtitle2">Recent AI Jobs</Typography>

          <Typography variant="caption" color="text.secondary">
            {query.isPending
              ? "Loading..."
              : query.isError
                ? "Unable to load jobs"
                : `${activeCount} active · ${failedCount} failed`}
          </Typography>
        </Stack>
      </AccordionSummary>

      <AccordionDetails>
        <Stack spacing={1.5}>
          {query.isError && (
            <Alert severity="error">{query.error.message}</Alert>
          )}

          {query.isSuccess && jobs.length === 0 && (
            <Typography variant="body2">No AI jobs available.</Typography>
          )}

          {query.isSuccess &&
            jobs.map((job) => (
              <Box
                key={job.id}
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1,
                }}
              >
                <Stack spacing={1}>
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography variant="body2">
                      {job.type.replace(/_/g, " ")}
                    </Typography>

                    <AiJobStatusBadge status={job.status} />
                  </Stack>

                  <Typography variant="caption" color="text.secondary">
                    Execution: {job.execution} · Attempts: {job.attempts}
                  </Typography>

                  {job.errorCode && (
                    <Typography variant="caption" color="error">
                      {job.errorCode}
                    </Typography>
                  )}

                  {canManage && job.status === "FAILED" && (
                    <RetryAiJobAction
                      job={job}
                      userId={userId}
                      ticketId={ticketId}
                      blocked={
                        job.type === "REPLY_DRAFT" && hasActiveReplyDraftJob
                      }
                    />
                  )}
                </Stack>
              </Box>
            ))}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
