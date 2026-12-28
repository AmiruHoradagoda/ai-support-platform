import Typography from "@mui/material/Typography";

import type { TicketPriority } from "../types";

const priorityConfig = {
  LOW: {
    label: "Low",
    color: "text.secondary",
  },
  NORMAL: {
    label: "Normal",
    color: "text.primary",
  },
  HIGH: {
    label: "High",
    color: "warning.main",
  },
  URGENT: {
    label: "Urgent",
    color: "error.main",
  },
} as const;

export function TicketPriorityBadge({
  priority,
}: {
  priority: TicketPriority;
}) {
  const config = priorityConfig[priority];

  return (
    <Typography
      component="span"
      variant="body2"
      sx={{
        color: config.color,
        whiteSpace: "nowrap",
        fontWeight: priority === "URGENT" || priority === "HIGH" ? 600 : 400,
      }}
    >
      {config.label}
    </Typography>
  );
}
