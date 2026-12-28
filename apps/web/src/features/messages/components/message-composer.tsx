"use client";

import { useState } from "react";

import {
  Alert,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useSendMessage } from "../hooks/use-send-message";

type Props = {
  userId: string;
  ticketId: string;
};

const MAX_MESSAGE_LENGTH = 5000;

export function MessageComposer({ userId, ticketId }: Props) {
  const [message, setMessage] = useState("");

  const mutation = useSendMessage(userId, ticketId);

  const body = message.trim();

  const isValid = body.length > 0 && body.length <= MAX_MESSAGE_LENGTH;

  return (
    <Stack
      component="form"
      spacing={1.5}
      onSubmit={(event) => {
        event.preventDefault();

        if (!isValid || mutation.isPending) return;

        mutation.mutate(
          { body },
          {
            onSuccess: () => setMessage(""),
          },
        );
      }}
    >
      <TextField
        fullWidth
        multiline
        minRows={3}
        maxRows={8}
        value={message}
        placeholder="Write your message..."
        disabled={mutation.isPending}
        onChange={(event) => {
          setMessage(event.target.value);
        }}
        slotProps={{
          htmlInput: {
            maxLength: MAX_MESSAGE_LENGTH,
            "aria-label": "Message",
          },
        }}
      />

      {mutation.isError && (
        <Alert severity="error">{mutation.error.message}</Alert>
      )}

      <Stack
        direction="row"
        spacing={2}
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography variant="caption" color="text.secondary">
          {message.length} / {MAX_MESSAGE_LENGTH}
        </Typography>

        <Button
          type="submit"
          variant="contained"
          disabled={!isValid || mutation.isPending}
          startIcon={
            mutation.isPending ? (
              <CircularProgress size={14} color="inherit" />
            ) : undefined
          }
        >
          {mutation.isPending ? "Sending..." : "Send message"}
        </Button>
      </Stack>
    </Stack>
  );
}
