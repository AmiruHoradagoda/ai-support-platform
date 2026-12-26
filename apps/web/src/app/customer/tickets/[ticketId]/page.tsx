"use client";

import { LoadingState, ErrorState } from "@/components/ui/feedback";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ApiError } from "@/lib/api/api-error";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketDetails } from "@/features/tickets/hooks/use-ticket-details";
import { TicketDetailsCard } from "@/features/tickets/components/ticket-details-card";
import { TicketConversation } from "@/features/messages/components/ticket-conversation";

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
    error,
    refetch,
  } = useTicketDetails(userId, ticketId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/customer" className="text-sm font-medium text-primary">
        Back to tickets
      </Link>

      {ticket && isError && (
        <ErrorState
          message="Unable to refresh ticket."
          onRetry={() => void refetch()}
        />
      )}
      {!userId || isPending ? (
        <LoadingState message="Loading ticket..." />
      ) : isError && !ticket ? (
        <ErrorState
          message={
            error instanceof ApiError && error.status === 404
              ? "Ticket not found."
              : "Unable to load ticket."
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <TicketDetailsCard ticket={ticket} />
          {userId && (
            <TicketConversation
              key={ticket.id}
              userId={userId}
              ticketId={ticket.id}
              canSend={
                ticket.customerId === userId && ticket.status !== "CLOSED"
              }
            />
          )}
        </>
      )}
    </div>
  );
}
