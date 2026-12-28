"use client";

import { useId, useState } from "react";

import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
} from "@mui/material";

import { useDisableAgent } from "../hooks/use-disable-agent";

type Props = {
  userId: string;
  agentId: string;
  agentName: string;
};

export function DisableAgentAction({ userId, agentId, agentName }: Props) {
  const [open, setOpen] = useState(false);

  const titleId = useId();
  const descriptionId = useId();

  const mutation = useDisableAgent(userId);

  function handleClose() {
    if (mutation.isPending) return;

    setOpen(false);
  }

  function handleDisable() {
    if (mutation.isPending || mutation.isSuccess) {
      return;
    }

    mutation.mutate(agentId, {
      onSuccess: () => setOpen(false),
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="text"
        color="error"
        size="small"
        disabled={mutation.isPending || mutation.isSuccess}
        onClick={() => {
          mutation.reset();
          setOpen(true);
        }}
      >
        Disable
      </Button>

      <Dialog
        open={open}
        onClose={handleClose}
        onKeyDown={(event) => {
          if (mutation.isPending && event.key === "Escape") {
            event.stopPropagation();
          }
        }}
        fullWidth
        maxWidth="xs"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        <DialogTitle id={titleId}>Disable agent?</DialogTitle>

        <DialogContent>
          <Stack spacing={2}>
            <DialogContentText id={descriptionId}>
              Disable the support agent account belonging to {agentName}?
            </DialogContentText>

            <Alert severity="warning">
              Existing sessions will be revoked. Assigned tickets will remain
              assigned to this agent.
            </Alert>

            {mutation.isError && (
              <Alert severity="error">{mutation.error.message}</Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button disabled={mutation.isPending} onClick={handleClose}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            disabled={mutation.isPending || mutation.isSuccess}
            onClick={handleDisable}
            startIcon={
              mutation.isPending ? (
                <CircularProgress size={14} color="inherit" />
              ) : undefined
            }
          >
            {mutation.isPending ? "Disabling..." : "Disable agent"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
