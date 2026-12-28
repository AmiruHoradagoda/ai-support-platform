"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";

import { useSendApprovedReply } from "../hooks/use-send-approved-reply";

type Props = {
  userId: string;
  ticketId: string;
  suggestionId: string;
  reply: string;
};

export function SendApprovedReplyAction({
  userId,
  ticketId,
  suggestionId,
  reply,
}: Props) {
  const [open, setOpen] = useState(false);

  const mutation = useSendApprovedReply(userId, ticketId);

  const handleClose = () => {
    if (mutation.isPending) return;

    setOpen(false);
  };

  const handleSend = () => {
    if (mutation.isPending || mutation.isSuccess) {
      return;
    }

    mutation.mutate(suggestionId, {
      onSuccess: () => setOpen(false),
    });
  };

  return (
    <>
      <Button
        type="button"
        variant="contained"
        size="small"
        disabled={mutation.isPending || mutation.isSuccess}
        onClick={() => {
          mutation.reset();
          setOpen(true);
        }}
      >
        {mutation.isSuccess ? "Reply sent" : "Send approved reply"}
      </Button>

      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="sm"
        aria-labelledby="send-reply-title"
        aria-describedby="send-reply-description"
      >
        <DialogTitle id="send-reply-title">Send approved reply?</DialogTitle>

        <DialogContent dividers>
          <Stack spacing={2}>
            <DialogContentText id="send-reply-description">
              This message will be sent to the customer and added to the ticket
              conversation.
            </DialogContentText>

            <Box
              sx={{
                p: 2,
                borderRadius: 1,
                bgcolor: "background.default",
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  lineHeight: 1.7,
                }}
              >
                {reply}
              </Typography>
            </Box>

            {mutation.isError && (
              <Alert severity="error">{mutation.error.message}</Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleClose} disabled={mutation.isPending}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSend}
            disabled={mutation.isPending || mutation.isSuccess}
            startIcon={
              mutation.isPending ? (
                <CircularProgress color="inherit" size={14} />
              ) : undefined
            }
          >
            {mutation.isPending ? "Sending..." : "Send reply"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
