"use client";

import { LoadingState, ErrorState } from "@/components/ui/feedback";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ApiError } from "@/lib/api/api-error";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketDetails } from "@/features/tickets/hooks/use-ticket-details";
import { TicketConversation } from "@/features/messages/components/ticket-conversation";
import { TicketAssignmentPanel } from "@/features/tickets/components/ticket-assignment-panel";
import { TicketWorkspaceSidebar } from "@/features/tickets/components/ticket-workspace-sidebar";
import { TicketWorkspaceLayout } from "@/features/tickets/components/ticket-workspace-layout";

import MuiButton from "@mui/material/Button";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";

export default function AgentTicketDetailsPage() {
  const { ticketId } = useParams<{ ticketId: string }>();

  const { data: user, isPending: isUserPending } = useCurrentUser();

  const userId = user?.role === "AGENT" ? user.id : undefined;

  const ticketQuery = useTicketDetails(userId, ticketId);

  if (isUserPending) {
    return <LoadingState message="Loading ticket..." />;
  }

  if (!userId) {
    return (
      <ErrorState
        title="Unable to load ticket"
        message="You must be signed in as an agent to view this ticket."
      />
    );
  }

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

  return (
    <div className="space-y-4">
      <MuiButton
        component={Link}
        href="/agent"
        color="inherit"
        startIcon={<ArrowBackOutlinedIcon />}
      >
        Back to ticket queue
      </MuiButton>

      <TicketWorkspaceLayout ticket={ticket}>
        {/* Main Ticket Workspace */}
        <div className="min-w-0 space-y-4">
          {userId && (
            <TicketConversation
              key={ticket.id}
              userId={userId}
              ticketId={ticket.id}
              workspaceMode
              canSend={isAssignedToMe && ticket.status !== "CLOSED"}
              canUseAi={isAssignedToMe && ticket.status !== "CLOSED"}
              canViewAiHistory={isAssignedToMe}
            />
          )}
        </div>

        {/* Right Tools Workspace */}
        <TicketWorkspaceSidebar
          key={`sidebar-${ticket.id}`}
          ticket={ticket}
          userId={userId}
          canManage={isAssignedToMe && ticket.status !== "CLOSED"}
          canViewInternal={isAssignedToMe}
          assignment={<TicketAssignmentPanel ticket={ticket} userId={userId} />}
        />
      </TicketWorkspaceLayout>
    </div>
  );
}
