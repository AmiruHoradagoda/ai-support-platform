"use client";

import { LoadingState, ErrorState } from "@/components/ui/feedback";

import Link from "next/link";
import { useParams } from "next/navigation";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketDetails } from "@/features/tickets/hooks/use-ticket-details";

import { TicketDetailsCard } from "@/features/tickets/components/ticket-details-card";
import { TicketAssignmentControl } from "@/features/tickets/components/ticket-assignment-control";
import { TicketStatusControl } from "@/features/tickets/components/ticket-status-control";
import { TicketClassificationControl } from "@/features/tickets/components/ticket-classification-control";
import { TicketActivityTimeline } from "@/features/tickets/components/ticket-activity-timeline";

import { TicketConversation } from "@/features/messages/components/ticket-conversation";

import { AiJobsPanel } from "@/features/ai/components/ai-jobs-panel";
import { AiTriagePanel } from "@/features/ai/components/ai-triage-panel";
import { AiReplyDraftPanel } from "@/features/ai/components/ai-reply-draft-panel";

export default function AdminTicketDetailsPage() {
  const { ticketId } = useParams<{
    ticketId: string;
  }>();

  const { data: user } = useCurrentUser();

  const userId = user?.role === "ADMIN" ? user.id : undefined;

  const query = useTicketDetails(userId, ticketId);

  if (!userId || query.isPending) {
    return <LoadingState message="Loading ticket..." />;
  }

  if (query.isError && !query.data) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const ticket = query.data;

  const canManage = ticket.status !== "CLOSED";

  return (
    <div className="space-y-6">
      <Link href="/admin/tickets" className="text-primary hover:underline">
        Back to All Tickets
      </Link>

      {query.isError && (
        <ErrorState
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      )}
      <TicketDetailsCard ticket={ticket} />

      <TicketAssignmentControl
        key={ticket.id}
        ticket={ticket}
        userId={userId}
      />

      <TicketConversation
        key={`conversation-${ticket.id}`}
        userId={userId}
        ticketId={ticket.id}
        canSend={canManage}
      />

      <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">Ticket Management</h2>

        <TicketStatusControl ticket={ticket} userId={userId} />

        <hr className="border-border" />

        <TicketClassificationControl ticket={ticket} userId={userId} />
      </section>

      <AiJobsPanel userId={userId} ticketId={ticket.id} canManage={canManage} />

      <AiTriagePanel
        userId={userId}
        ticketId={ticket.id}
        canReview={canManage}
      />

      <AiReplyDraftPanel
        key={`reply-${ticket.id}`}
        userId={userId}
        ticketId={ticket.id}
        canManage={canManage}
      />

      <TicketActivityTimeline
        key={`activity-${ticket.id}`}
        userId={userId}
        ticketId={ticket.id}
      />
    </div>
  );
}
