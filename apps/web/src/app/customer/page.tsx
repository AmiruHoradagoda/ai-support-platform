"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import Link from "next/link";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useMyTickets } from "@/features/tickets/hooks/use-my-tickets";
import { TicketTable } from "@/features/tickets/components/ticket-table";
import { Button } from "@/components/ui/button";
import { useTicketListParams } from "@/features/tickets/hooks/use-ticket-list-params";
import { TicketListLayout } from "@/features/tickets/components/ticket-list-layout";
import MuiButton from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Pagination from "@mui/material/Pagination";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";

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
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography component="h1" variant="h4">
            My Tickets
          </Typography>

          <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>
            Manage and track your support requests.
          </Typography>
        </div>

        <MuiButton
          component={Link}
          href="/customer/tickets/new"
          variant="contained"
          startIcon={<AddOutlinedIcon />}
        >
          New ticket
        </MuiButton>
      </div>

      <TicketListLayout params={params} onApply={applyFilters}>
        {/* Ticket List */}
        {isUserError ? (
          <ErrorState message="Unable to load your account." />
        ) : !userId || isPending ? (
          <LoadingState message="Loading tickets..." />
        ) : isError ? (
          <ErrorState
            title="Unable to load tickets"
            message={error.message}
            onRetry={() => {
              if (!isFetching) {
                void refetch();
              }
            }}
          />
        ) : data.data.length === 0 ? (
          <EmptyState
            title="No matching tickets"
            message="Create a ticket or adjust your filters."
          />
        ) : (
          <TicketTable tickets={data.data} />
        )}

        {/* Pagination */}
        {userId && data && !isError && (
          <div className="flex flex-wrap items-center justify-between gap-3">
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
        )}
      </TicketListLayout>
    </div>
  );
}
