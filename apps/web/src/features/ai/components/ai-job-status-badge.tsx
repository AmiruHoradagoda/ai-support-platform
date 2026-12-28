import { Box, Stack, Typography } from "@mui/material";

import type { AiJobStatus } from "../types";

const statusConfig = {
  QUEUED: {
    label: "Queued",
    color: "text.secondary",
  },
  RUNNING: {
    label: "Running",
    color: "info.main",
  },
  SUCCEEDED: {
    label: "Succeeded",
    color: "success.main",
  },
  FAILED: {
    label: "Failed",
    color: "error.main",
  },
} as const;

export function AiJobStatusBadge({ status }: { status: AiJobStatus }) {
  const { label, color } = statusConfig[status];

  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
      <Box
        aria-hidden
        sx={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          bgcolor: color,
        }}
      />

      <Typography
        variant="caption"
        color={color}
        sx={{ fontWeight: 500, whiteSpace: "nowrap" }}
      >
        {label}
      </Typography>
    </Stack>
  );
}
