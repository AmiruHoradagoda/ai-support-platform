"use client";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketQueue } from "@/features/tickets/hooks/use-ticket-queue";
import { TicketQueueTable } from "@/features/tickets/components/ticket-queue-table";

import type { TicketQueueParams } from "@/features/tickets/types";

const params: TicketQueueParams = {
  page: 1,
  limit: 10,
  sortBy: "createdAt",
  sortOrder: "desc",
};

export default function AgentPage() {
  const { data: user } = useCurrentUser();

  const { data, isPending, isError, error, refetch } = useTicketQueue(
    user?.role === "AGENT" ? user.id : undefined,
    params,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Ticket Queue</h1>

        <p className="mt-1 text-sm text-muted">
          View and manage support tickets.
        </p>
      </div>

      {isPending ? (
        <p>Loading tickets...</p>
      ) : isError ? (
        <div className="space-y-3">
          <p className="text-danger">{error.message}</p>

          <button
            onClick={() => void refetch()}
            className="text-primary hover:underline"
          >
            Try again
          </button>
        </div>
      ) : data.data.length === 0 ? (
        <div className="rounded-lg border border-border p-8 text-center">
          No tickets found.
        </div>
      ) : (
        <>
          <p className="text-sm text-muted">Total tickets: {data.meta.total}</p>

          <TicketQueueTable tickets={data.data} />
        </>
      )}
    </div>
  );
}
