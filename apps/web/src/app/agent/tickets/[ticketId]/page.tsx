"use client";

import { LoadingState, ErrorState } from "@/components/ui/feedback";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ApiError } from "@/lib/api/api-error";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useTicketDetails } from "@/features/tickets/hooks/use-ticket-details";
import { TicketStatusControl } from "@/features/tickets/components/ticket-status-control";
import { TicketClassificationControl } from "@/features/tickets/components/ticket-classification-control";
import { TicketActivityTimeline } from "@/features/tickets/components/ticket-activity-timeline";
import { TicketConversation } from "@/features/messages/components/ticket-conversation";
import { AiJobsPanel } from "@/features/ai/components/ai-jobs-panel";
import { AiTriagePanel } from "@/features/ai/components/ai-triage-panel";
import { AiReplyDraftPanel } from "@/features/ai/components/ai-reply-draft-panel";
import { TicketAssignmentPanel } from "@/features/tickets/components/ticket-assignment-panel";
import { useState } from "react";

import MuiButton from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Divider from "@mui/material/Divider";

import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import { TicketWorkspaceLayout } from "@/features/tickets/components/ticket-workspace-layout";
export default function AgentTicketDetailsPage() {
  const { ticketId } = useParams<{ ticketId: string }>();

  const { data: user } = useCurrentUser();

  const userId = user?.role === "AGENT" ? user.id : undefined;

  const ticketQuery = useTicketDetails(userId, ticketId);

  type WorkspaceTab = "ai" | "manage" | "activity";
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("ai");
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
            />
          )}
        </div>

        {/* Right Tools Workspace */}
        <aside
          aria-label="Ticket management tools"
          className="
    min-w-0 space-y-4
    xl:sticky xl:top-20
    xl:max-h-[calc(100dvh-6rem)]
    xl:overflow-y-auto
    xl:overscroll-contain
  "
        >
          <TicketAssignmentPanel
            key={ticket.id}
            ticket={ticket}
            userId={userId}
            agentName={user?.name}
          />
          {isAssignedToMe && userId && (
            <>
              {/* Workspace Tabs */}
              <Paper variant="outlined">
                <Tabs
                  value={activeTab}
                  onChange={(_, value: WorkspaceTab) => setActiveTab(value)}
                  variant="fullWidth"
                  aria-label="Ticket workspace tools"
                >
                  <Tab
                    value="ai"
                    label="AI Assistant"
                    id="tab-ai"
                    aria-controls="panel-ai"
                    sx={{ minWidth: 0 }}
                  />

                  <Tab
                    value="manage"
                    label="Manage"
                    id="tab-manage"
                    aria-controls="panel-manage"
                    sx={{ minWidth: 0 }}
                  />

                  <Tab
                    value="activity"
                    label="Activity"
                    id="tab-activity"
                    aria-controls="panel-activity"
                    sx={{ minWidth: 0 }}
                  />
                </Tabs>
              </Paper>

              {/* AI Assistant Panel */}
              <div
                role="tabpanel"
                id="panel-ai"
                aria-labelledby="tab-ai"
                hidden={activeTab !== "ai"}
                className="space-y-4"
              >
                <AiJobsPanel
                  key={`ai-jobs-${ticket.id}`}
                  userId={userId}
                  ticketId={ticket.id}
                  canManage={ticket.status !== "CLOSED"}
                />

                <AiTriagePanel
                  key={`triage-${ticket.id}`}
                  userId={userId}
                  ticketId={ticket.id}
                  canReview={ticket.status !== "CLOSED"}
                />

                <details>
                  <summary className="cursor-pointer text-sm font-medium">
                    Draft history
                  </summary>

                  <AiReplyDraftPanel
                    key={`reply-${ticket.id}`}
                    userId={userId}
                    ticketId={ticket.id}
                    canManage={ticket.status !== "CLOSED"}
                    showGenerate={false}
                  />
                </details>
              </div>

              {/* Ticket Management Panel */}
              <div
                role="tabpanel"
                id="panel-manage"
                aria-labelledby="tab-manage"
                hidden={activeTab !== "manage"}
              >
                <Paper variant="outlined" className="space-y-4 p-4">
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
                </Paper>
              </div>

              {/* Activity Panel */}
              <div
                role="tabpanel"
                id="panel-activity"
                aria-labelledby="tab-activity"
                hidden={activeTab !== "activity"}
              >
                <TicketActivityTimeline
                  key={`activity-${ticket.id}`}
                  userId={userId}
                  ticketId={ticket.id}
                />
              </div>
            </>
          )}
        </aside>
      </TicketWorkspaceLayout>
    </div>
  );
}
