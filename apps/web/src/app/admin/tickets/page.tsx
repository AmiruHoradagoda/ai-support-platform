"use client";

import { Suspense } from "react";

import {
  Alert,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { useTicketQueue } from "@/features/tickets/hooks/use-ticket-queue";

import { useTicketListParams } from "@/features/tickets/hooks/use-ticket-list-params";

import { TicketQueueTable } from "@/features/tickets/components/ticket-queue-table";

import { TicketListLayout } from "@/features/tickets/components/ticket-list-layout";

export default function AdminTicketsPage() {
  return (
    <Suspense fallback={<LoadingTickets />}>
      <AdminTicketQueueContent />
    </Suspense>
  );
}

function AdminTicketQueueContent() {
  const { data: user } = useCurrentUser();

  const userId = user?.role === "ADMIN" && user.active ? user.id : undefined;

  const { params, applyFilters, changePage } = useTicketListParams(true);

  const query = useTicketQueue(userId, params);

  const totalPages = Math.max(1, query.data?.meta.totalPages ?? 1);

  if (!userId) return null;

  return (
    <Stack spacing={3}>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 600 }}>
        All tickets
      </Typography>

      <TicketListLayout params={params} onApply={applyFilters} showAssignment>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          {query.isPending ? (
            <LoadingTickets />
          ) : query.isError ? (
            <Stack spacing={1.5}>
              <Alert severity="error">{query.error.message}</Alert>

              <Button
                size="small"
                disabled={query.isFetching}
                onClick={() => void query.refetch()}
              >
                Try again
              </Button>
            </Stack>
          ) : (
            <>
              <Typography variant="caption" color="text.secondary">
                {query.data.meta.total} matching tickets
              </Typography>

              {query.data.data.length === 0 ? (
                <Paper
                  variant="outlined"
                  sx={{
                    p: 5,
                    textAlign: "center",
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    No tickets found
                  </Typography>
                </Paper>
              ) : (
                <TicketQueueTable tickets={query.data.data} workspace="admin" />
              )}
            </>
          )}

          {(params.page > 1 || totalPages > 1) && (
            <Stack
              direction="row"
              sx={{ alignItems: "center", justifyContent: "space-between" }}
            >
              <Button
                size="small"
                variant="outlined"
                disabled={params.page <= 1}
                onClick={() => changePage(params.page - 1)}
              >
                Previous
              </Button>

              <Typography variant="caption" color="text.secondary">
                {query.data
                  ? `Page ${params.page} of ${totalPages}`
                  : `Page ${params.page}`}
              </Typography>

              <Button
                size="small"
                variant="outlined"
                disabled={
                  query.isFetching || !query.data || params.page >= totalPages
                }
                onClick={() => changePage(params.page + 1)}
              >
                Next
              </Button>
            </Stack>
          )}
        </Stack>
      </TicketListLayout>
    </Stack>
  );
}

function LoadingTickets() {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      role="status"
      sx={{ py: 5, justifyContent: "center", alignItems: "center" }}
    >
      <CircularProgress size={20} />

      <Typography variant="body2" color="text.secondary">
        Loading tickets...
      </Typography>
    </Stack>
  );
}
