"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import { useAiJobs } from "../hooks/use-ai-jobs";
import { AiJobStatusBadge } from "./ai-job-status-badge";
import { RetryAiJobAction } from "./retry-ai-job-action";

type Props = {
  userId: string;
  ticketId: string;
  canManage: boolean;
};

export function AiJobsPanel({ userId, ticketId, canManage }: Props) {
  const { data, isPending, isError, error, refetch } = useAiJobs(
    userId,
    ticketId,
  );

  if (isPending) {
    return <LoadingState message="Loading AI jobs..." />;
  }

  if (isError && !data) {
    return (
      <ErrorState message={error.message} onRetry={() => void refetch()} />
    );
  }
  const hasActiveReplyDraftJob = data.data.some(
    (job) =>
      job.type === "REPLY_DRAFT" &&
      (job.status === "QUEUED" || job.status === "RUNNING"),
  );
  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      {isError && (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      )}
      <h2 className="text-lg font-semibold">Recent AI Jobs</h2>

      {data.data.length === 0 && (
        <EmptyState
          title="No AI jobs found"
          description="AI jobs will appear here once requested."
        />
      )}

      {data.data.map((job) => (
        <div
          key={job.id}
          className="space-y-2 rounded-md border border-border p-3"
        >
          <div className="flex items-center justify-between">
            <p className="font-medium">{job.type.replace(/_/g, " ")}</p>

            <AiJobStatusBadge status={job.status} />
          </div>

          <p className="text-xs text-muted">
            Execution: {job.execution}
            {" · "}
            Attempts: {job.attempts}
          </p>

          {job.errorCode && (
            <p className="text-sm text-danger">{job.errorCode}</p>
          )}

          {canManage && job.status === "FAILED" && (
            <RetryAiJobAction
              job={job}
              userId={userId}
              ticketId={ticketId}
              blocked={job.type === "REPLY_DRAFT" && hasActiveReplyDraftJob}
            />
          )}
        </div>
      ))}
    </section>
  );
}
