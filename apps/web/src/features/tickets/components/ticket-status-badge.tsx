import Box from "@mui/material/Box";

import type { TicketStatus } from "../types";

const statusConfig = {
  OPEN: {
    label: "Open",
    color: "info.main",
  },
  IN_PROGRESS: {
    label: "In progress",
    color: "warning.main",
  },
  WAITING_FOR_CUSTOMER: {
    label: "Waiting for customer",
    color: "warning.main",
  },
  RESOLVED: {
    label: "Resolved",
    color: "success.main",
  },
  CLOSED: {
    label: "Closed",
    color: "text.secondary",
  },
} as const;

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const config = statusConfig[status];

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        whiteSpace: "nowrap",
        fontSize: "0.8125rem",
        fontWeight: 500,
      }}
    >
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          bgcolor: config.color,
        }}
      />

      {config.label}
    </Box>
  );
}
