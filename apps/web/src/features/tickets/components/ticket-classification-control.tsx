"use client";

import { useState } from "react";

import Select from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";

import { Button } from "@/components/ui/button";

import {
  TICKET_PRIORITIES,
  TICKET_CATEGORIES,
  type TicketDetails,
  type UpdateTicketClassificationInput,
} from "../types";

import { useUpdateTicketClassification } from "../hooks/use-update-ticket-classification";

type Props = {
  ticket: TicketDetails;
  userId: string;
};

export function TicketClassificationControl({ ticket, userId }: Props) {
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");

  const mutation = useUpdateTicketClassification(userId);

  const nextPriority = TICKET_PRIORITIES.find(
    (value) => value === priority && value !== ticket.priority,
  );

  const nextCategory = TICKET_CATEGORIES.find(
    (value) => value === category && value !== ticket.category,
  );

  const hasChanges = Boolean(nextPriority || nextCategory);

  function handleUpdate() {
    if (!hasChanges || mutation.isPending || ticket.status === "CLOSED") {
      return;
    }

    const input: UpdateTicketClassificationInput = {};

    if (nextPriority) {
      input.priority = nextPriority;
    }

    if (nextCategory) {
      input.category = nextCategory;
    }

    mutation.mutate(
      {
        ticketId: ticket.id,
        input,
      },
      {
        onSuccess: () => {
          setPriority("");
          setCategory("");
        },
      },
    );
  }

  if (ticket.status === "CLOSED") {
    return (
      <Typography variant="body2" color="text.secondary">
        Classification is read-only.
      </Typography>
    );
  }

  return (
    <div className="space-y-4">
      <Typography variant="subtitle2">Classification</Typography>

      {/* Priority */}
      <div className="space-y-1.5">
        <label htmlFor="ticket-priority" className="text-sm font-medium">
          Priority
        </label>

        <Select<string>
          native
          fullWidth
          size="small"
          value={nextPriority ?? ""}
          disabled={mutation.isPending}
          onChange={(event) => setPriority(event.target.value)}
          inputProps={{
            id: "ticket-priority",
          }}
        >
          <option value="">Keep current ({ticket.priority})</option>

          {TICKET_PRIORITIES.filter((value) => value !== ticket.priority).map(
            (value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ),
          )}
        </Select>
      </div>

      {/* Category */}
      <div className="space-y-1.5">
        <label htmlFor="ticket-category" className="text-sm font-medium">
          Category
        </label>

        <Select<string>
          native
          fullWidth
          size="small"
          value={nextCategory ?? ""}
          disabled={mutation.isPending}
          onChange={(event) => setCategory(event.target.value)}
          inputProps={{
            id: "ticket-category",
          }}
        >
          <option value="">Keep current ({ticket.category})</option>

          {TICKET_CATEGORIES.filter((value) => value !== ticket.category).map(
            (value) => (
              <option key={value} value={value}>
                {value.replace(/_/g, " ")}
              </option>
            ),
          )}
        </Select>
      </div>

      <Button
        className="w-full"
        disabled={!hasChanges}
        isLoading={mutation.isPending}
        onClick={handleUpdate}
      >
        Update classification
      </Button>

      {mutation.isError && (
        <Alert severity="error" onClose={() => mutation.reset()}>
          {mutation.error.message}
        </Alert>
      )}
    </div>
  );
}
