"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import { useState } from "react";

import { useTicketActivities } from "../hooks/use-ticket-activities";

type Props = {
  userId: string;
  ticketId: string;
};

export function TicketActivityTimeline({ userId, ticketId }: Props) {
  const [page, setPage] = useState(1);

  const { data, isPending, isError, error, refetch } = useTicketActivities(
    userId,
    ticketId,
    page,
    10,
  );

  if (isPending) {
    return <LoadingState message="Loading activities..." />;
  }

  if (isError && !data) {
    return (
      <ErrorState message={error.message} onRetry={() => void refetch()} />
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      {isError && (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      )}
      <h2 className="text-lg font-semibold">Ticket Activity</h2>

      {data.data.length === 0 && (
        <EmptyState
          title="No activities found"
          description="Ticket activity will appear here."
        />
      )}

      <ol className="space-y-5 border-l border-border pl-4">
        {data.data.map((activity) => (
          <li key={activity.id}>
            <p className="font-medium capitalize">
              {activity.action.toLowerCase().replace(/_/g, " ")}
            </p>

            <p className="text-sm text-muted">
              {activity.actor?.name ?? "System"}
            </p>

            <p className="text-xs text-muted">
              {new Date(activity.createdAt).toLocaleString()}
            </p>
          </li>
        ))}
      </ol>

      <div className="flex items-center justify-between">
        <button
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
          className="rounded border px-3 py-1 disabled:opacity-50"
        >
          Previous
        </button>

        <p className="text-sm text-muted">
          Page {page} of {Math.max(1, data.meta.totalPages)}
        </p>

        <button
          disabled={page >= data.meta.totalPages}
          onClick={() => setPage(page + 1)}
          className="rounded border px-3 py-1 disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </section>
  );
}
