"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketQueue } from "@/features/tickets/hooks/use-ticket-queue";
import { TicketQueueTable } from "@/features/tickets/components/ticket-queue-table";

import { Suspense } from "react";

import { TicketFilters } from "@/features/tickets/components/ticket-filters";

import { useTicketListParams } from "@/features/tickets/hooks/use-ticket-list-params";
import { useClaimTicket } from "@/features/tickets/hooks/use-claim-ticket";
import { ApiError } from "@/lib/api/api-error";
export default function AgentPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading ticket queue..." />}>
      <AgentQueueContent />
    </Suspense>
  );
}
function AgentQueueContent() {
  const { params, applyFilters, changePage } = useTicketListParams(true);

  const { data: user } = useCurrentUser();
  const claimMutation = useClaimTicket(user?.id);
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
        {claimMutation.isError && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {claimMutation.error instanceof ApiError &&
            claimMutation.error.status === 409
              ? "This ticket has changed or is no longer available to claim."
              : claimMutation.error.message}
          </div>
        )}
        {claimMutation.isSuccess && (
          <div
            role="status"
            className="rounded-md bg-green-50 p-3 text-sm text-green-700"
          >
            Ticket claimed successfully.
          </div>
        )}
      </div>

      {data && isError && (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      )}
      {isPending ? (
        <LoadingState message="Loading tickets..." />
      ) : isError && !data ? (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      ) : data.data.length === 0 ? (
        <EmptyState
          title="No tickets found"
          description="Try adjusting your search or filters."
        />
      ) : (
        <>
          <p className="text-sm text-muted">Total tickets: {data.meta.total}</p>
          <TicketQueueTable
            tickets={data.data}
            onClaim={(ticketId) => claimMutation.mutate(ticketId)}
            claimingTicketId={
              claimMutation.isPending ? claimMutation.variables : undefined
            }
          />{" "}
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
