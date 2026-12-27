"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import Pagination from "@mui/material/Pagination";

import { Button } from "@/components/ui/button";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketQueue } from "@/features/tickets/hooks/use-ticket-queue";
import { TicketQueueTable } from "@/features/tickets/components/ticket-queue-table";

import { Suspense } from "react";

import { TicketListLayout } from "@/features/tickets/components/ticket-list-layout";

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
  const { data, isPending, isError, error, refetch, isFetching } =
    useTicketQueue(user?.role === "AGENT" ? user.id : undefined, params);
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <Typography component="h1" variant="h4">
          Ticket Queue
        </Typography>
      </div>

      {/* Claim Notifications */}
      {claimMutation.isError && (
        <Alert severity="error" onClose={() => claimMutation.reset()}>
          {claimMutation.error instanceof ApiError &&
          claimMutation.error.status === 409
            ? "This ticket has changed or is no longer available to claim."
            : claimMutation.error.message}
        </Alert>
      )}

      {claimMutation.isSuccess && (
        <Alert severity="success" onClose={() => claimMutation.reset()}>
          Ticket claimed successfully.
        </Alert>
      )}

      <TicketListLayout params={params} onApply={applyFilters} showAssignment>
        {/* Queue Results */}
        {isPending ? (
          <LoadingState message="Loading tickets..." />
        ) : isError ? (
          <ErrorState
            title="Unable to load ticket queue"
            message={error.message}
            onRetry={() => {
              if (!isFetching) {
                void refetch();
              }
            }}
          />
        ) : (
          <>
            {data.data.length === 0 ? (
              <EmptyState
                title="No matching tickets"
                message="Try adjusting your filters."
              />
            ) : (
              <TicketQueueTable
                tickets={data.data}
                onClaim={(ticketId) => claimMutation.mutate(ticketId)}
                claimingTicketId={
                  claimMutation.isPending ? claimMutation.variables : undefined
                }
              />
            )}

            {/* Pagination */}
            <div
              className="flex flex-wrap items-center
            justify-between gap-3"
            >
              <Typography variant="body2" color="text.secondary">
                Showing {data.data.length} of {data.meta.total} tickets
              </Typography>

              {data.meta.totalPages > 0 &&
              data.meta.page <= data.meta.totalPages ? (
                <Pagination
                  count={data.meta.totalPages}
                  page={data.meta.page}
                  color="primary"
                  shape="rounded"
                  disabled={isFetching}
                  onChange={(_, page) => changePage(page)}
                />
              ) : data.meta.page > 1 ? (
                <Button variant="secondary" onClick={() => changePage(1)}>
                  Return to first page
                </Button>
              ) : null}
            </div>
          </>
        )}
      </TicketListLayout>
    </div>
  );
}
