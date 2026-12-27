"use client";

import Paper from "@mui/material/Paper";
import Avatar from "@mui/material/Avatar";
import Alert from "@mui/material/Alert";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/api-error";

import type { TicketDetails } from "../types";
import { useClaimTicket } from "../hooks/use-claim-ticket";

type Props = {
  ticket: TicketDetails;
  userId?: string;
  agentName?: string;
};

export function TicketAssignmentPanel({ ticket, userId, agentName }: Props) {
  const claimMutation = useClaimTicket(userId);

  const isAssignedToMe = Boolean(userId) && ticket.assignedAgentId === userId;

  const isUnassigned = ticket.assignedAgentId === null;

  const canClaim =
    Boolean(userId) && isUnassigned && ticket.status !== "CLOSED";

  return (
    <Paper component="section" variant="outlined" className="space-y-4 p-4">
      <h2 className="text-base font-semibold">Ticket Assignment</h2>

      <div className="flex items-center gap-3">
        <Avatar
          sx={{
            width: 38,
            height: 38,
            bgcolor: isAssignedToMe ? "primary.main" : "action.selected",
            color: isAssignedToMe ? "primary.contrastText" : "text.secondary",
          }}
        />

        <div>
          <p className="text-sm font-semibold">
            {isAssignedToMe
              ? (agentName ?? "Assigned to you")
              : isUnassigned
                ? "Unassigned"
                : "Assigned to another agent"}
          </p>

          <p className="text-xs text-muted-foreground">
            {isAssignedToMe
              ? "Assigned to you"
              : isUnassigned
                ? "No agent assigned"
                : "Already assigned"}
          </p>
        </div>
      </div>

      {canClaim && (
        <Button
          type="button"
          className="w-full"
          isLoading={claimMutation.isPending}
          onClick={() => {
            if (!claimMutation.isPending) {
              claimMutation.mutate(ticket.id);
            }
          }}
        >
          Claim ticket
        </Button>
      )}

      {ticket.status === "CLOSED" && (
        <Alert severity="info">This ticket is closed.</Alert>
      )}

      {claimMutation.isError && (
        <Alert severity="error" onClose={() => claimMutation.reset()}>
          {claimMutation.error instanceof ApiError &&
          claimMutation.error.status === 409
            ? "This ticket is no longer available to claim."
            : claimMutation.error.message}
        </Alert>
      )}
    </Paper>
  );
}
