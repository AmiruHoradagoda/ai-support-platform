"use client";

import { useState } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Alert, Button, Divider, Paper, Stack, Tab, Tabs } from "@mui/material";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { useTicketDetails } from "@/features/tickets/hooks/use-ticket-details";

import { TicketAssignmentControl } from "@/features/tickets/components/ticket-assignment-control";

import { TicketStatusControl } from "@/features/tickets/components/ticket-status-control";

import { TicketClassificationControl } from "@/features/tickets/components/ticket-classification-control";

import { TicketActivityTimeline } from "@/features/tickets/components/ticket-activity-timeline";

import { TicketWorkspaceLayout } from "@/features/tickets/components/ticket-workspace-layout";

import { TicketConversation } from "@/features/messages/components/ticket-conversation";

import { AiJobsPanel } from "@/features/ai/components/ai-jobs-panel";

import { AiTriagePanel } from "@/features/ai/components/ai-triage-panel";

import { AiReplyDraftPanel } from "@/features/ai/components/ai-reply-draft-panel";

import { LoadingState } from "@/components/ui/feedback";

type TabValue = "ai" | "manage" | "activity";

export default function AdminTicketDetailsPage() {
  const { ticketId } = useParams<{
    ticketId: string;
  }>();

  const [activeTab, setActiveTab] = useState<TabValue>("ai");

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
          />
        </div>

        {/* Admin tools */}
        <div className="min-w-0 space-y-4">
          <TicketAssignmentControl
            key={`assignment-${ticket.id}`}
            ticket={ticket}
            userId={userId}
          />

          <Paper variant="outlined">
            <Tabs
              value={activeTab}
              onChange={(_, value: TabValue) => setActiveTab(value)}
              variant="fullWidth"
              aria-label="Admin ticket tools"
            >
              <Tab
                label="AI"
                value="ai"
                id="admin-tab-ai"
                aria-controls="admin-panel-ai"
              />

              <Tab
                label="Manage"
                value="manage"
                id="admin-tab-manage"
                aria-controls="admin-panel-manage"
              />

              <Tab
                label="Activity"
                value="activity"
                id="admin-tab-activity"
                aria-controls="admin-panel-activity"
              />
            </Tabs>
          </Paper>

          {/* AI tab */}
          <div
            hidden={activeTab !== "ai"}
            role="tabpanel"
            id="admin-panel-ai"
            aria-labelledby="admin-tab-ai"
          >
            <Stack spacing={2}>
              <AiJobsPanel
                key={`jobs-${ticket.id}`}
                userId={userId}
                ticketId={ticket.id}
                canManage={canManage}
              />

              <AiTriagePanel
                key={`triage-${ticket.id}`}
                userId={userId}
                ticketId={ticket.id}
                canReview={canManage}
              />

              <details>
                <summary className="cursor-pointer text-sm font-medium">
                  Draft history
                </summary>

                <AiReplyDraftPanel
                  key={`reply-${ticket.id}`}
                  userId={userId}
                  ticketId={ticket.id}
                  canManage={canManage}
                  showGenerate={false}
                />
              </details>
            </Stack>
          </div>

          {/* Manage tab */}
          <div
            hidden={activeTab !== "manage"}
            role="tabpanel"
            id="admin-panel-manage"
            aria-labelledby="admin-tab-manage"
          >
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Stack spacing={2}>
                <TicketStatusControl
                  key={`status-${ticket.id}`}
                  ticket={ticket}
                  userId={userId}
                />

                <Divider />

                <TicketClassificationControl
                  key={`classification-${ticket.id}`}
                  ticket={ticket}
                  userId={userId}
                />
              </Stack>
            </Paper>
          </div>

          {/* Activity tab */}
          <div
            hidden={activeTab !== "activity"}
            role="tabpanel"
            id="admin-panel-activity"
            aria-labelledby="admin-tab-activity"
          >
            <TicketActivityTimeline
              key={`activity-${ticket.id}`}
              userId={userId}
              ticketId={ticket.id}
            />
          </div>
        </div>
      </TicketWorkspaceLayout>
    </Stack>
  );
}
