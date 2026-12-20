"use client";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketQueue } from "@/features/tickets/hooks/use-ticket-queue";
import { TicketQueueTable } from "@/features/tickets/components/ticket-queue-table";

import { Suspense } from "react";

import { TicketFilters } from "@/features/tickets/components/ticket-filters";

import { useTicketListParams } from "@/features/tickets/hooks/use-ticket-list-params";

export default function AgentPage() {
  return (
    <Suspense fallback={<p>Loading ticket queue...</p>}>
      <AgentQueueContent />
    </Suspense>
  );
}
function AgentQueueContent() {
  const { params, applyFilters, changePage } = useTicketListParams(true);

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
        <TicketFilters
          key={JSON.stringify(params)}
          params={params}
          onApply={applyFilters}
          showAssignment
        />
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
          <div className="flex items-center justify-between">
            <button
              disabled={params.page <= 1}
              onClick={() => changePage(params.page - 1)}
              className="rounded-md border border-border px-4 py-2 disabled:opacity-50"
            >
              Previous
            </button>

            <p className="text-sm text-muted">
              Page {data.meta.page} of {data.meta.totalPages}
            </p>

            <button
              disabled={params.page >= data.meta.totalPages}
              onClick={() => changePage(params.page + 1)}
              className="rounded-md border border-border px-4 py-2 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
