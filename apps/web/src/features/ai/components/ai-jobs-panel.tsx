"use client";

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
import { AiJobStatusBadge } from "./ai-job-status-badge";
import { RetryAiJobAction } from "./retry-ai-job-action";

type Props = {
  userId: string;
  ticketId: string;
  canManage: boolean;
};

const jobLabels = {
  TRIAGE: "Ticket triage",
  REPLY_DRAFT: "Reply draft",
} as const;

export function AiJobsPanel({ userId, ticketId, canManage }: Props) {
  const query = useAiJobs(userId, ticketId);

  const jobs = query.data?.data ?? [];

  const hasActiveReplyDraftJob = jobs.some(
    (job) =>
      job.type === "REPLY_DRAFT" &&
      (job.status === "QUEUED" || job.status === "RUNNING"),
  );

  return (
    <Paper variant="outlined">
      <Box sx={{ px: 2, py: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Recent AI jobs
        </Typography>
      </Box>

      <Divider />

      {query.isPending ? (
        <Stack
          direction="row"
          spacing={1.5}
          role="status"
          sx={{ p: 2, alignItems: "center" }}
        >
          <CircularProgress size={16} />

          <Typography variant="body2" color="text.secondary">
            Loading AI jobs...
          </Typography>
        </Stack>
      ) : query.isError ? (
        <Stack spacing={1} sx={{ p: 2 }}>
          <Alert severity="error">{query.error.message}</Alert>

          <Button
            size="small"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Refresh status
          </Button>
        </Stack>
      ) : jobs.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
          No AI jobs found.
        </Typography>
      ) : (
        <Stack divider={<Divider flexItem />}>
          {jobs.map((job) => (
            <Box key={job.id} sx={{ px: 2, py: 1.5 }}>
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {jobLabels[job.type]}
                </Typography>

                <AiJobStatusBadge status={job.status} />
              </Stack>

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 0.5 }}
              >
                Execution {job.execution}
                {" · "}
                Attempts {job.attempts}
              </Typography>

              {job.errorCode && (
                <Typography
                  variant="caption"
                  color="error.main"
                  sx={{ display: "block", mt: 1 }}
                >
                  {job.errorCode}
                </Typography>
              )}

              {canManage && job.status === "FAILED" && (
                <Box sx={{ mt: 1.5 }}>
                  <RetryAiJobAction
                    job={job}
                    userId={userId}
                    ticketId={ticketId}
                    blocked={
                      job.type === "REPLY_DRAFT" && hasActiveReplyDraftJob
                    }
                  />
                </Box>
              )}
            </Box>
          ))}
        </Stack>
      )}

      {!query.isError && query.data?.meta.hasMore && (
        <>
          <Divider />

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", px: 2, py: 1 }}
          >
            Showing {jobs.length} most recent jobs.
          </Typography>
        </>
      )}
    </Paper>
  );
}
