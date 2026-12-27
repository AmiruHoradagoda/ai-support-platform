"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import { Suspense } from "react";

import { Button } from "@/components/ui/button";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { useTicketQueue } from "@/features/tickets/hooks/use-ticket-queue";

import { useTicketListParams } from "@/features/tickets/hooks/use-ticket-list-params";

import { TicketListLayout } from "@/features/tickets/components/ticket-list-layout";

import { TicketQueueTable } from "@/features/tickets/components/ticket-queue-table";

export default function AdminTicketsPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading tickets..." />}>
      <AdminTicketQueueContent />
    </Suspense>
  );
}
function AdminTicketQueueContent() {
  const { data: user } = useCurrentUser();

  const userId = user?.role === "ADMIN" ? user.id : undefined;

  const { params, applyFilters, changePage } = useTicketListParams(true);

  const query = useTicketQueue(userId, params);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">All Tickets</h1>

      <TicketListLayout params={params} onApply={applyFilters} showAssignment>
        {query.data && query.isError && (
          <ErrorState
            message={query.error.message}
            onRetry={() => void query.refetch()}
          />
        )}
        {query.isPending ? (
          <LoadingState message="Loading tickets..." />
        ) : query.isError && !query.data ? (
          <ErrorState
            message={query.error.message}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <>
            <p className="text-sm text-muted">
              Total tickets: {query.data.meta.total}
            </p>

            {query.data.data.length === 0 ? (
              <EmptyState
                title="No tickets found"
                description="Try adjusting your search or filters."
              />
            ) : (
              <TicketQueueTable tickets={query.data.data} workspace="admin" />
            )}

            <div className="flex items-center justify-between">
              <Button
                variant="secondary"
                disabled={params.page <= 1}
                onClick={() => changePage(params.page - 1)}
              >
                Previous
              </Button>

              <p className="text-sm text-muted">
                Page {params.page} of {Math.max(1, query.data.meta.totalPages)}
              </p>

              <Button
                variant="secondary"
                disabled={params.page >= query.data.meta.totalPages}
                onClick={() => changePage(params.page + 1)}
              >
                Next
              </Button>
            </div>
          </>
        )}
      </TicketListLayout>
    </div>
  );
}
