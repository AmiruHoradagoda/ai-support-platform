"use client";

import { useState } from "react";

import { TICKET_PRIORITIES, TICKET_CATEGORIES } from "../types";

import type { TicketDetails, UpdateTicketClassificationInput } from "../types";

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

  if (ticket.status === "CLOSED") {
    return <p>Closed tickets cannot be modified.</p>;
  }

  function handleUpdate() {
    if (!hasChanges) return;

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

  return (
    <div className="space-y-4">
      <h3 className="font-medium">Classification</h3>

      <div>
        <label htmlFor="ticket-priority" className="block text-sm font-medium">
          Priority
        </label>

        <select
          id="ticket-priority"
          value={nextPriority ?? ""}
          onChange={(e) => setPriority(e.target.value)}
          disabled={mutation.isPending}
          className="w-full rounded-md border border-border bg-surface p-2"
        >
          <option value="">Keep current ({ticket.priority})</option>

          {TICKET_PRIORITIES.filter((value) => value !== ticket.priority).map(
            (value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ),
          )}
        </select>
      </div>

      <div>
        <label htmlFor="ticket-category" className="block text-sm font-medium">
          Category
        </label>

        <select
          id="ticket-category"
          value={nextCategory ?? ""}
          onChange={(e) => setCategory(e.target.value)}
          disabled={mutation.isPending}
          className="w-full rounded-md border border-border bg-surface p-2"
        >
          <option value="">Keep current ({ticket.category})</option>

          {TICKET_CATEGORIES.filter((value) => value !== ticket.category).map(
            (value) => (
              <option key={value} value={value}>
                {value.replace(/_/g, " ")}
              </option>
            ),
          )}
        </select>
      </div>

      <button
        type="button"
        disabled={!hasChanges || mutation.isPending}
        onClick={handleUpdate}
        className="rounded-md bg-primary px-4 py-2 text-white disabled:opacity-50"
      >
        {mutation.isPending ? "Updating..." : "Update Classification"}
      </button>

      {mutation.isError && (
        <p role="alert" className="text-sm text-danger">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
