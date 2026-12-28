"use client";

import { useId, useState, type ReactNode } from "react";

import {
  Box,
  Divider,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";

import type { TicketDetails } from "../types";

import { TicketStatusControl } from "./ticket-status-control";
import { TicketClassificationControl } from "./ticket-classification-control";
import { TicketActivityTimeline } from "./ticket-activity-timeline";

import { AiTriagePanel } from "@/features/ai/components/ai-triage-panel";
import { AiJobsPanel } from "@/features/ai/components/ai-jobs-panel";

type SidebarTab = "manage" | "triage" | "activity";

type Props = {
  ticket: TicketDetails;
  userId: string;

  canManage: boolean;
  canViewInternal: boolean;

  assignment: ReactNode;
};

export function TicketWorkspaceSidebar({
  ticket,
  userId,
  canManage,
  canViewInternal,
  assignment,
}: Props) {
  const id = useId();

  const [tab, setTab] = useState<SidebarTab>("triage");

  return (
    <Stack
      component="aside"
      aria-label="Ticket workspace sidebar"
      spacing={2}
      sx={{
        minWidth: 0,
        minHeight: 0,
        "@media (min-width: 80rem)": {
          flex: 1,
        },
      }}
    >
      {/* Assignment remains visible */}
      <Box sx={{ flexShrink: 0 }}>{assignment}</Box>

      {canViewInternal && (
        <Paper
          variant="outlined"
          sx={{
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            overflow: "hidden",
            "@media (min-width: 80rem)": {
              flex: 1,
            },
          }}
        >
          <Tabs
            value={tab}
            onChange={(_, value: SidebarTab) => setTab(value)}
            variant="fullWidth"
            aria-label="Ticket management tabs"
            sx={{ flexShrink: 0 }}
          >
            <Tab
              label="Manage"
              value="manage"
              id={`${id}-manage`}
              aria-controls={`${id}-manage-panel`}
            />

            <Tab
              label="AI Triage"
              value="triage"
              id={`${id}-triage`}
              aria-controls={`${id}-triage-panel`}
            />

            <Tab
              label="Activity"
              value="activity"
              id={`${id}-activity`}
              aria-controls={`${id}-activity-panel`}
            />
          </Tabs>

          <Divider />

          <Box
            sx={{
              p: 2,
              minHeight: 0,

              "@media (min-width: 80rem)": {
                flex: 1,
                overflowY: "auto",
                overscrollBehavior: "contain",
              },
            }}
          >
            <Box
              role="tabpanel"
              id={`${id}-manage-panel`}
              aria-labelledby={`${id}-manage`}
              hidden={tab !== "manage"}
            >
              {canManage ? (
                <Stack spacing={2}>
                  <TicketStatusControl ticket={ticket} userId={userId} />

                  <Divider />

                  <TicketClassificationControl
                    ticket={ticket}
                    userId={userId}
                  />
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  This ticket is read-only.
                </Typography>
              )}
            </Box>

            <Box
              role="tabpanel"
              id={`${id}-triage-panel`}
              aria-labelledby={`${id}-triage`}
              hidden={tab !== "triage"}
            >
              <Stack spacing={2}>
                <AiTriagePanel
                  userId={userId}
                  ticketId={ticket.id}
                  canReview={canManage}
                />

                <AiJobsPanel
                  userId={userId}
                  ticketId={ticket.id}
                  canManage={canManage}
                />
              </Stack>
            </Box>

            <Box
              role="tabpanel"
              id={`${id}-activity-panel`}
              aria-labelledby={`${id}-activity`}
              hidden={tab !== "activity"}
            >
              <TicketActivityTimeline userId={userId} ticketId={ticket.id} />
            </Box>
          </Box>
        </Paper>
      )}
    </Stack>
  );
}
