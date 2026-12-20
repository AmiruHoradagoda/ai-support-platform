"use client";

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
    <Suspense fallback={<p>Loading tickets...</p>}>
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
      {!userId || isPending ? (
        <p className="text-muted">Loading tickets...</p>
      ) : isError ? (
        <div className="space-y-3">
          <p role="alert" className="text-danger">
            {error.message}
          </p>

          <Button
            variant="secondary"
            onClick={() => refetch()}
            isLoading={isFetching}
          >
            Try again
          </Button>
        </div>
      ) : data.data.length === 0 ? (
        <div
          className="rounded-xl border border-border
          bg-surface p-12 text-center"
        >
          <p className="font-medium">No tickets yet</p>

          <p className="mt-2 text-sm text-muted">
            Create a ticket when you need support.
          </p>
        </div>
      ) : (
        <>
          <TicketTable tickets={data.data} />

          <p className="text-sm text-muted">
            Showing {data.data.length} of {data.meta.total} tickets
          </p>
        </>
      )}
      {userId && data && !isError && (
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
