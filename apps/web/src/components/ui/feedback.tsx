"use client";

import type { ReactNode } from "react";

import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import MuiButton from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";

type LoadingStateProps = {
  message?: string;
};

export function LoadingState({ message = "Loading..." }: LoadingStateProps) {
  return (
    <Stack
      role="status"
      spacing={2}
      sx={{ py: 6, alignItems: "center", justifyContent: "center" }}
    >
      <CircularProgress size={28} aria-hidden="true" />

      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Stack>
  );
}

type ErrorStateProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
};

export function ErrorState({
  title = "Something went wrong",
  message = "Please try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <Alert
      severity="error"
      variant="outlined"
      action={
        onRetry ? (
          <MuiButton color="inherit" size="small" onClick={onRetry}>
            Retry
          </MuiButton>
        ) : undefined
      }
    >
      <AlertTitle>{title}</AlertTitle>

      {message}
    </Alert>
  );
}

type EmptyStateProps = {
  title?: string;
  message?: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({
  title = "No results found",
  message,
  description,
  action,
}: EmptyStateProps) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 5,
        textAlign: "center",
      }}
    >
      <Stack spacing={1.5} sx={{ alignItems: "center" }}>
        <InboxOutlinedIcon
          aria-hidden="true"
          sx={{
            fontSize: 40,
            color: "text.secondary",
          }}
        />

        <Typography variant="h6">{title}</Typography>

        <Typography variant="body2" color="text.secondary">
          {description ?? message ?? "No records available."}
        </Typography>

        {action}
      </Stack>
    </Paper>
  );
}
