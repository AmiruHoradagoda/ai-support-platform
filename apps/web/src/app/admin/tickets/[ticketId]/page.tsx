"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Alert, Button, Stack } from "@mui/material";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { useTicketDetails } from "@/features/tickets/hooks/use-ticket-details";

import { TicketAssignmentControl } from "@/features/tickets/components/ticket-assignment-control";

import { TicketWorkspaceLayout } from "@/features/tickets/components/ticket-workspace-layout";

import { TicketConversation } from "@/features/messages/components/ticket-conversation";

import { TicketWorkspaceSidebar } from "@/features/tickets/components/ticket-workspace-sidebar";

import { LoadingState } from "@/components/ui/feedback";

export default function AdminTicketDetailsPage() {
  const { ticketId } = useParams<{
    ticketId: string;
  }>();

  const { data: user } = useCurrentUser();

  const userId = user?.role === "ADMIN" && user.active ? user.id : undefined;

  const query = useTicketDetails(userId, ticketId);

  if (!userId || query.isPending) {
    return <LoadingState message="Loading ticket..." />;
  }

  if (query.isError) {
    return (
      <Stack spacing={2}>
        <Link href="/admin/tickets" className="text-sm text-primary">
          Back to all tickets
        </Link>

        <Alert severity="error">{query.error.message}</Alert>

        <Button variant="outlined" onClick={() => void query.refetch()}>
          Retry
        </Button>
      </Stack>
    );
  }

  const ticket = query.data;

  const canManage = ticket.status !== "CLOSED";

  return (
    <Stack spacing={2}>
      <Link
        href="/admin/tickets"
        className="text-sm text-primary hover:underline"
      >
        ← Back to all tickets
      </Link>

      <TicketWorkspaceLayout ticket={ticket}>
        {/* Main content */}
        <div className="min-w-0 space-y-4">
          <TicketConversation
            key={ticket.id}
            userId={userId}
            ticketId={ticket.id}
            workspaceMode
            canSend={canManage}
            canUseAi={canManage}
            canViewAiHistory
          />
        </div>

        {/* Admin tools */}
        <TicketWorkspaceSidebar
          key={`sidebar-${ticket.id}`}
          ticket={ticket}
          userId={userId}
          canManage={canManage}
          canViewInternal
          assignment={
            <TicketAssignmentControl ticket={ticket} userId={userId} />
          }
        />
      </TicketWorkspaceLayout>
    </Stack>
  );
}
