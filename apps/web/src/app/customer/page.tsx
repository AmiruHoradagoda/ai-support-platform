"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import Link from "next/link";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useMyTickets } from "@/features/tickets/hooks/use-my-tickets";
import { TicketTable } from "@/features/tickets/components/ticket-table";
import { Button } from "@/components/ui/button";
import { useTicketListParams } from "@/features/tickets/hooks/use-ticket-list-params";
import { TicketFilters } from "@/features/tickets/components/ticket-filters";
import { Suspense } from "react";
export default function CustomerPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading tickets..." />}>
      <CustomerTicketsContent />
    </Suspense>
  );
}
function CustomerTicketsContent() {
  const { data: user, isError: isUserError } = useCurrentUser();
  const { params, applyFilters, changePage } = useTicketListParams();
  const userId =
    !isUserError && user?.active && user.role === "CUSTOMER"
      ? user.id
      : undefined;

  const { data, isPending, isError, error, refetch, isFetching } = useMyTickets(
    userId,
    params,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">My Tickets</h1>
        <Link
          href="/customer/tickets/new"
          className="rounded-lg bg-primary px-4 py-2
            text-sm font-medium text-white"
        >
          + New ticket
        </Link>
      </div>
      <TicketFilters
        key={JSON.stringify(params)}
        params={params}
        onApply={applyFilters}
      />
      {data && isError && (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      )}
      {!userId || isPending ? (
        <LoadingState message="Loading tickets..." />
      ) : isError && !data ? (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      ) : data.data.length === 0 ? (
        <EmptyState
          title="No tickets found"
          description="Create a support ticket or adjust your filters."
        />
      ) : (
        <>
          <TicketTable tickets={data.data} />

          <p className="text-sm text-muted">
            Showing {data.data.length} of {data.meta.total} tickets
          </p>
        </>
      )}
      {userId && data && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">
            Page {data.meta.page} of {Math.max(1, data.meta.totalPages)}
          </p>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={params.page <= 1 || isFetching}
              onClick={() => changePage(params.page - 1)}
            >
              Previous
            </Button>

            <Button
              variant="secondary"
              disabled={params.page >= data.meta.totalPages || isFetching}
              onClick={() => changePage(params.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
