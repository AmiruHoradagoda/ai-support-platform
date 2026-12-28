"use client";

import Link from "next/link";

import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import MuiLink from "@mui/material/Link";

import type { TicketSummary } from "../types";

import { TicketStatusBadge } from "./ticket-status-badge";
import { TicketPriorityBadge } from "./ticket-priority-badge";

type TicketTableProps = {
  tickets: TicketSummary[];
};

export function TicketTable({ tickets }: TicketTableProps) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table
        size="small"
        aria-label="My support tickets"
        sx={{ minWidth: 680 }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Subject</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Priority</TableCell>
            <TableCell>Category</TableCell>
            <TableCell>Created</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {tickets.map((ticket) => (
            <TableRow key={ticket.id} hover>
              <TableCell sx={{ py: 2 }}>
                <MuiLink
                  component={Link}
                  href={`/customer/tickets/${ticket.id}`}
                  underline="hover"
                  sx={{ fontWeight: 500, overflowWrap: "anywhere" }}
                >
                  {ticket.subject}
                </MuiLink>
              </TableCell>

              <TableCell>
                <TicketStatusBadge status={ticket.status} />
              </TableCell>

              <TableCell>
                <TicketPriorityBadge priority={ticket.priority} />
              </TableCell>

              <TableCell>{ticket.category.replace(/_/g, " ")}</TableCell>

              <TableCell
                sx={{
                  whiteSpace: "nowrap",
                  color: "text.secondary",
                }}
              >
                {new Date(ticket.createdAt).toLocaleDateString()}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
