"use client";

import { useState } from "react";

import Select from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";

import { Button } from "@/components/ui/button";

import type { TicketDetails } from "../types";
import { TicketStatusBadge } from "./ticket-status-badge";
import { TICKET_STATUS_TRANSITIONS } from "../constants/status-transitions";
import { useUpdateTicketStatus } from "../hooks/use-update-ticket-status";

type Props = {
  ticket: TicketDetails;
  userId: string;
};

export function TicketStatusControl({ ticket, userId }: Props) {
  const [selectedStatus, setSelectedStatus] = useState("");
  const [confirmClose, setConfirmClose] = useState(false);

  const mutation = useUpdateTicketStatus(userId);

  const allowedStatuses = TICKET_STATUS_TRANSITIONS[ticket.status];

  const nextStatus = allowedStatuses.find(
    (status) => status === selectedStatus,
  );

  function handleUpdate() {
    if (!nextStatus || mutation.isPending) return;

    setConfirmClose(false);

    mutation.mutate(
      {
        ticketId: ticket.id,
        status: nextStatus,
      },
      {
        onSuccess: () => setSelectedStatus(""),
      },
    );
  }

  return (
    <div className="space-y-3">
      <Typography variant="subtitle2">Ticket status</Typography>

      <div className="flex items-center justify-between">
        <Typography variant="body2" color="text.secondary">
          Current status
        </Typography>

        <TicketStatusBadge status={ticket.status} />
      </div>

      {allowedStatuses.length === 0 ? (
        <Alert severity="info">No further status transitions allowed.</Alert>
      ) : (
        <>
          <label htmlFor="ticket-status" className="text-sm font-medium">
            Change status
          </label>

          <Select<string>
            native
            fullWidth
            size="small"
            value={nextStatus ?? ""}
            disabled={mutation.isPending}
            onChange={(event) => setSelectedStatus(event.target.value)}
            inputProps={{
              id: "ticket-status",
            }}
          >
            <option value="">Select next status</option>

            {allowedStatuses.map((status) => (
              <option key={status} value={status}>
                {status.replace(/_/g, " ")}
              </option>
            ))}
          </Select>

          <Button
            className="w-full"
            disabled={!nextStatus}
            isLoading={mutation.isPending}
            onClick={() => {
              if (nextStatus === "CLOSED") {
                setConfirmClose(true);
              } else {
                handleUpdate();
              }
            }}
          >
            Update status
          </Button>
        </>
      )}

      {mutation.isError && (
        <Alert severity="error" onClose={() => mutation.reset()}>
          {mutation.error.message}
        </Alert>
      )}

      <Dialog
        open={confirmClose && nextStatus === "CLOSED"}
        onClose={() => setConfirmClose(false)}
        aria-labelledby="close-ticket-title"
        aria-describedby="close-ticket-description"
      >
        <DialogTitle id="close-ticket-title">Close this ticket?</DialogTitle>

        <DialogContent>
          <DialogContentText id="close-ticket-description">
            Closing this ticket prevents further changes and replies. It cannot
            be reopened through the current ticket workflow.
          </DialogContentText>
        </DialogContent>

        <DialogActions>
          <Button variant="secondary" onClick={() => setConfirmClose(false)}>
            Cancel
          </Button>

          <Button
            variant="danger"
            isLoading={mutation.isPending}
            onClick={() => {
              if (nextStatus === "CLOSED") {
                handleUpdate();
              }
            }}
          >
            Close ticket
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
