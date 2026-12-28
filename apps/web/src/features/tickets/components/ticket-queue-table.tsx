"use client";

import Link from "next/link";

import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import MuiLink from "@mui/material/Link";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import type { TicketQueueItem } from "../types";

import { TicketStatusBadge } from "./ticket-status-badge";
import { TicketPriorityBadge } from "./ticket-priority-badge";

type Props = {
  tickets: TicketQueueItem[];
  workspace?: "agent" | "admin";
  onClaim?: (ticketId: string) => void;
  claimingTicketId?: string;
};

export function TicketQueueTable({
  tickets,
  workspace = "agent",
  onClaim,
  claimingTicketId,
}: Props) {
  const showClaim = workspace === "agent" && Boolean(onClaim);

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table
        size="small"
        aria-label="Support ticket queue"
        sx={{ minWidth: 800 }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Ticket / Customer</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Priority</TableCell>
            <TableCell>Category</TableCell>
            <TableCell>Assigned Agent</TableCell>

            {showClaim && <TableCell align="right">Actions</TableCell>}
          </TableRow>
        </TableHead>

        <TableBody>
          {tickets.map((ticket) => (
            <TableRow key={ticket.id} hover>
              {/* Subject */}
              <TableCell sx={{ minWidth: 180 }}>
                <MuiLink
                  component={Link}
                  href={`/${workspace}/tickets/${ticket.id}`}
                  underline="hover"
                  sx={{ fontWeight: 500, overflowWrap: "anywhere" }}
                >
                  {ticket.subject
                    .toLowerCase()
                    .replace(/\b\w/g, (character) => character.toUpperCase())}
                </MuiLink>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block" }}
                >
                  {ticket.customer.name
                    .toLowerCase()
                    .replace(/\b\w/g, (character) => character.toUpperCase())}
                </Typography>
              </TableCell>

              {/* Status */}
              <TableCell>
                <TicketStatusBadge status={ticket.status} />
              </TableCell>

              {/* Priority */}
              <TableCell>
                <TicketPriorityBadge priority={ticket.priority} />
              </TableCell>

              {/* Category */}
              <TableCell>
                {ticket.category
                  .toLowerCase()
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (character) => character.toUpperCase())}
              </TableCell>

              {/* Assignment */}
              <TableCell>
                {ticket.assignedAgent ? (
                  <>
                    <Typography variant="body2">
                      {ticket.assignedAgent.name
                        .toLowerCase()
                        .replace(/\b\w/g, (character) =>
                          character.toUpperCase(),
                        )}
                    </Typography>

                    {!ticket.assignedAgent.active && (
                      <Typography variant="caption" color="error">
                        Inactive agent
                      </Typography>
                    )}
                  </>
                ) : (
                  <Badge variant="default">Unassigned</Badge>
                )}
              </TableCell>

              {/* Claim Action */}
              {showClaim && (
                <TableCell align="right">
                  {!ticket.assignedAgent && ticket.status !== "CLOSED" ? (
                    <Button
                      type="button"
                      disabled={claimingTicketId !== undefined}
                      isLoading={claimingTicketId === ticket.id}
                      onClick={() => onClaim?.(ticket.id)}
                    >
                      Claim
                    </Button>
                  ) : (
                    <Typography color="text.secondary">—</Typography>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
