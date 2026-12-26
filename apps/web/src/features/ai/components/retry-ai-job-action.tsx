"use client";

import { Button } from "@/components/ui/button";
import { useRetryAiJob } from "../hooks/use-retry-ai-job";
import type { AiJobListItem } from "../types";

const MAX_EXECUTIONS = 3;

type Props = {
  job: AiJobListItem;
  userId: string;
  ticketId: string;
  blocked?: boolean;
};

export function RetryAiJobAction({
  job,
  userId,
  ticketId,
  blocked = false,
}: Props) {
  const mutation = useRetryAiJob(userId, ticketId);

  if (job.status !== "FAILED") return null;

  if (job.execution >= MAX_EXECUTIONS) {
    return (
      <p className="text-sm text-muted">Maximum execution limit reached.</p>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        disabled={mutation.isPending || blocked}
        onClick={() => mutation.mutate(job.id)}
      >
        {mutation.isPending ? "Retrying..." : "Retry AI Job"}
      </Button>

      <p className="text-xs text-muted">
        Remaining retries: {MAX_EXECUTIONS - job.execution}
      </p>

      <p className="text-xs text-muted">
        Retry is available 30 seconds after failure.
      </p>

      {mutation.isError && (
        <p role="alert" className="text-sm text-danger">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
