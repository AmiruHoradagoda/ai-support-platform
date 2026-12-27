import { Box, Stack, Typography } from "@mui/material";

type Props = {
  connected: boolean;
  connecting: boolean;
};

export function RealtimeStatus({ connected, connecting }: Props) {
  const color = connected
    ? "success.main"
    : connecting
      ? "info.main"
      : "warning.main";

  const label = connected
    ? "Live updates"
    : connecting
      ? "Connecting..."
      : "Periodic refresh";

  return (
    <Stack
      direction="row"
      spacing={0.75}
      role="status"
      sx={{ alignItems: "center" }}
    >
      <Box
        aria-hidden
        sx={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          bgcolor: color,
        }}
      />

      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Stack>
  );
}
