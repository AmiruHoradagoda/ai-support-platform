"use client";

import { useState } from "react";

import type { TicketDetails } from "../types";

import { TICKET_STATUS_TRANSITIONS } from "../constants/status-transitions";

import { useUpdateTicketStatus } from "../hooks/use-update-ticket-status";

type Props = {
  ticket: TicketDetails;
  userId: string;
};

export function TicketStatusControl({ ticket, userId }: Props) {
  const [selectedStatus, setSelectedStatus] = useState("");

  const mutation = useUpdateTicketStatus(userId);

  const allowedStatuses = TICKET_STATUS_TRANSITIONS[ticket.status];

  const nextStatus = allowedStatuses.find(
    (status) => status === selectedStatus,
  );

  if (allowedStatuses.length === 0) {
    return <p>No further status transitions allowed.</p>;
  }

  return (
    <div className="space-y-3">
      <label htmlFor="ticket-status" className="block text-sm font-medium">
        Change status
      </label>

      <select
        id="ticket-status"
        value={nextStatus ?? ""}
        disabled={mutation.isPending}
        onChange={(e) => setSelectedStatus(e.target.value)}
        className="w-full rounded-md border border-border bg-surface p-2"
      >
        <option value="">Select next status</option>

        {allowedStatuses.map((status) => (
          <option key={status} value={status}>
            {status.replace(/_/g, " ")}
          </option>
        ))}
      </select>

      <button
        type="button"
        disabled={!nextStatus || mutation.isPending}
        onClick={() => {
          if (!nextStatus) return;

          mutation.mutate(
            {
              ticketId: ticket.id,
              status: nextStatus,
            },
            {
              onSuccess: () => setSelectedStatus(""),
            },
          );
        }}
        className="rounded-md bg-primary px-4 py-2 text-white disabled:opacity-50"
      >
        {mutation.isPending ? "Updating..." : "Update Status"}
      </button>

      {mutation.isError && (
        <p role="alert" className="text-sm text-danger">
          {mutation.error.message}
        </p>
      )}
    </div>
  );
}
