"use client";

import { LoadingState, ErrorState } from "@/components/ui/feedback";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ApiError } from "@/lib/api/api-error";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketDetails } from "@/features/tickets/hooks/use-ticket-details";
import { useClaimTicket } from "@/features/tickets/hooks/use-claim-ticket";
import { TicketDetailsCard } from "@/features/tickets/components/ticket-details-card";
import { TicketStatusControl } from "@/features/tickets/components/ticket-status-control";
import { TicketClassificationControl } from "@/features/tickets/components/ticket-classification-control";
import { TicketActivityTimeline } from "@/features/tickets/components/ticket-activity-timeline";
import { TicketConversation } from "@/features/messages/components/ticket-conversation";
import { AiJobsPanel } from "@/features/ai/components/ai-jobs-panel";
import { AiTriagePanel } from "@/features/ai/components/ai-triage-panel";
import { AiReplyDraftPanel } from "@/features/ai/components/ai-reply-draft-panel";

export default function AgentTicketDetailsPage() {
  const { ticketId } = useParams<{ ticketId: string }>();

  const { data: user } = useCurrentUser();

  const userId = user?.role === "AGENT" ? user.id : undefined;

  const ticketQuery = useTicketDetails(userId, ticketId);

  const claimMutation = useClaimTicket(userId);

  if (ticketQuery.isPending) {
    return <LoadingState message="Loading ticket..." />;
  }

  if (ticketQuery.isError && !ticketQuery.data) {
    const error = ticketQuery.error;

    return (
      <div className="space-y-4">
        <Link href="/agent" className="text-primary">
          Back to Ticket Queue
        </Link>

        <ErrorState
          message={
            error instanceof ApiError && error.status === 404
              ? "Ticket not found."
              : error.message
          }
          onRetry={() => void ticketQuery.refetch()}
        />
      </div>
    );
  }

  const ticket = ticketQuery.data;

  const isAssignedToMe = Boolean(userId) && ticket.assignedAgentId === userId;

  const canClaim =
    Boolean(userId) &&
    ticket.assignedAgentId === null &&
    ticket.status !== "CLOSED";

  return (
    <div className="space-y-6">
      <Link href="/agent" className="text-sm text-primary hover:underline">
        Back to Ticket Queue
      </Link>

      {ticketQuery.isError && (
        <ErrorState
          message={ticketQuery.error.message}
          onRetry={() => void ticketQuery.refetch()}
        />
      )}
      <TicketDetailsCard ticket={ticket} />
      {userId && (
        <TicketConversation
          key={ticket.id}
          userId={userId}
          ticketId={ticket.id}
          canSend={isAssignedToMe && ticket.status !== "CLOSED"}
        />
      )}
      <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">Ticket Assignment</h2>
        {isAssignedToMe && userId && (
          <AiJobsPanel
            key={`ai-jobs-${ticket.id}`}
            userId={userId}
            ticketId={ticket.id}
            canManage={ticket.status !== "CLOSED"}
          />
        )}
        {isAssignedToMe && userId && (
          <AiTriagePanel
            key={`ai-triage-${ticket.id}`}
            userId={userId}
            ticketId={ticket.id}
            canReview={ticket.status !== "CLOSED"}
          />
        )}
        {isAssignedToMe && userId && (
          <AiReplyDraftPanel
            key={`reply-${ticket.id}`}
            userId={userId}
            ticketId={ticket.id}
            canManage={ticket.status !== "CLOSED"}
          />
        )}
        {canClaim && (
          <button
            type="button"
            disabled={claimMutation.isPending}
            onClick={() => claimMutation.mutate(ticket.id)}
            className="rounded-md bg-primary px-4 py-2 text-white disabled:opacity-50"
          >
            {claimMutation.isPending ? "Claiming..." : "Claim Ticket"}
          </button>
        )}

        {claimMutation.isError && (
          <p role="alert" className="text-sm text-danger">
            {claimMutation.error.message}
          </p>
        )}
      </section>

      {isAssignedToMe && userId && (
        <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <h2 className="text-lg font-semibold">Ticket Management</h2>

          <TicketStatusControl
            key={`status-${ticket.id}`}
            ticket={ticket}
            userId={userId}
          />

          <hr className="border-border" />

          <TicketClassificationControl
            key={`classification-${ticket.id}`}
            ticket={ticket}
            userId={userId}
          />
          {userId && (
            <TicketActivityTimeline
              key={`activity-${ticket.id}`}
              userId={userId}
              ticketId={ticket.id}
            />
          )}
        </section>
      )}
    </div>
  );
}
