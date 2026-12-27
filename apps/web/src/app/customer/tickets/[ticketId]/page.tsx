"use client";

import { LoadingState, ErrorState } from "@/components/ui/feedback";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ApiError } from "@/lib/api/api-error";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketDetails } from "@/features/tickets/hooks/use-ticket-details";
import { TicketDetailsCard } from "@/features/tickets/components/ticket-details-card";
import { TicketConversation } from "@/features/messages/components/ticket-conversation";
import MuiButton from "@mui/material/Button";
import BackIcon from "@mui/icons-material/ArrowBackOutlined";

export default function TicketDetailsPage() {
  const { ticketId } = useParams<{
    ticketId: string;
  }>();

  const { data: user, isError: isUserError } = useCurrentUser();

  const userId =
    !isUserError && user?.active && user.role === "CUSTOMER"
      ? user.id
      : undefined;

  const {
    data: ticket,
    isPending,
    isError,
    isFetching,
    error,
    refetch,
  } = useTicketDetails(userId, ticketId);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Back Navigation */}
      <MuiButton
        component={Link}
        href="/customer"
        color="inherit"
        startIcon={<BackIcon />}
      >
        Back to tickets
      </MuiButton>

      {isUserError ? (
        <ErrorState message="Unable to load your account." />
      ) : !userId || isPending ? (
        <LoadingState message="Loading ticket..." />
      ) : isError ? (
        <ErrorState
          title="Unable to load ticket"
          message={
            error instanceof ApiError && error.status === 404
              ? "Ticket not found."
              : "Please try again."
          }
          onRetry={
            error instanceof ApiError && error.status === 404
              ? undefined
              : () => {
                  if (!isFetching) {
                    void refetch();
                  }
                }
          }
        />
      ) : (
        <div
          className="grid items-start gap-6
          xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]"
        >
          {/* Ticket Details */}
          <TicketDetailsCard ticket={ticket} />

          {/* Conversation */}
          <div className="min-w-0">
            <TicketConversation
              key={ticket.id}
              userId={userId}
              ticketId={ticket.id}
              canSend={
                ticket.customerId === userId && ticket.status !== "CLOSED"
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
