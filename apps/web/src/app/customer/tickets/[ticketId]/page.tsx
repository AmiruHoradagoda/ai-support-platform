"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ApiError } from "@/lib/api/api-error";
import { Button } from "@/components/ui/button";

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
    isFetching,
  } = useTicketDetails(userId, ticketId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/customer" className="text-sm font-medium text-primary">
        Back to tickets
      </Link>

      {!userId || isPending ? (
        <p className="text-muted">Loading ticket...</p>
      ) : isError ? (
        <div
          className="space-y-4 rounded-xl
          border border-border bg-surface p-6"
        >
          <p role="alert" className="text-danger">
            {error instanceof ApiError && error.status === 404
              ? "Ticket not found."
              : "Unable to load ticket."}
          </p>

          <Button
            variant="secondary"
            onClick={() => refetch()}
            isLoading={isFetching}
          >
            Try again
          </Button>
        </div>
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
