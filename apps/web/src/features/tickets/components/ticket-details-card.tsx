import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";

import type { TicketDetails } from "../types";

import { TicketStatusBadge } from "./ticket-status-badge";
import { TicketPriorityBadge } from "./ticket-priority-badge";

export function TicketDetailsCard({ ticket }: { ticket: TicketDetails }) {
  return (
    <Paper
      component="article"
      variant="outlined"
      className="min-w-0 space-y-5 p-5 sm:p-6"
    >
      {/* Ticket Header */}
      <div className="space-y-3">
        <Typography
          component="h1"
          variant="h5"
          sx={{
            overflowWrap: "anywhere",
          }}
        >
          {ticket.subject
            .toLowerCase()
            .replace(/\b\w/g, (character) => character.toUpperCase())}
        </Typography>

        <div className="flex flex-wrap gap-2">
          <TicketStatusBadge status={ticket.status} />

          <TicketPriorityBadge priority={ticket.priority} />
        </div>
      </div>

      <Divider />

      {/* Ticket Metadata */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Typography variant="caption" color="text.secondary">
            Category
          </Typography>

          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {ticket.category.replace(/_/g, " ")}
          </Typography>
        </div>

        <div>
          <Typography variant="caption" color="text.secondary">
            Priority
          </Typography>

          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {ticket.priority}
          </Typography>
        </div>

        <div>
          <Typography variant="caption" color="text.secondary">
            Created at
          </Typography>

          <Typography
            component="time"
            dateTime={ticket.createdAt}
            variant="body2"
            sx={{ display: "block" }}
          >
            {new Date(ticket.createdAt).toLocaleString()}
          </Typography>
        </div>

        <div>
          <Typography variant="caption" color="text.secondary">
            Last updated
          </Typography>

          <Typography
            component="time"
            dateTime={ticket.updatedAt}
            variant="body2"
            sx={{ display: "block" }}
          >
            {new Date(ticket.updatedAt).toLocaleString()}
          </Typography>
        </div>
      </div>

      <Divider />

      {/* Ticket Description */}
      <div className="space-y-3">
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
          Description
        </Typography>

        <Typography
          variant="body2"
          sx={{
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
          }}
        >
          {ticket.description}
        </Typography>
      </div>

      <Divider />

      {/* Ticket Reference */}
      <div>
        <Typography variant="caption" color="text.secondary">
          Ticket reference
        </Typography>

        <Typography
          component="span"
          variant="caption"
          sx={{ overflowWrap: "anywhere" }}
        >
          {ticket.id}
        </Typography>
      </div>
    </Paper>
  );
}
