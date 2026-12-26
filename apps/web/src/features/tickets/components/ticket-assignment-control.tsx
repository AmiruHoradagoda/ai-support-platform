"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { useAgents } from "@/features/staff/hooks/use-agents";
import { useAssignTicket } from "../hooks/use-assign-ticket";

import type { TicketDetails } from "../types";

type Props = {
  ticket: TicketDetails;
  userId: string;
};

export function TicketAssignmentControl({ ticket, userId }: Props) {
  const [selectedAgentId, setSelectedAgentId] = useState("");

  const [search, setSearch] = useState("");

  const agentsQuery = useAgents(userId, {
    page: 1,
    limit: 100,
    active: true,
    search: search || undefined,
  });

  const mutation = useAssignTicket(userId, ticket.id);

  const selectedAgent = agentsQuery.data?.data.find(
    (agent) => agent.id === selectedAgentId,
  );

  const canAssign =
    ticket.status !== "CLOSED" &&
    agentsQuery.isSuccess &&
    Boolean(selectedAgent?.active) &&
    selectedAgentId !== ticket.assignedAgentId &&
    !mutation.isPending;

  return (
    <section className="space-y-3 rounded-lg border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">Ticket Assignment</h2>

      <p className="text-sm text-muted">
        {ticket.assignedAgentId ? "Currently assigned" : "Unassigned"}
      </p>

      {ticket.status === "CLOSED" ? (
        <p>Closed tickets cannot be reassigned.</p>
      ) : (
        <>
          <input
            aria-label="Search active agents"
            placeholder="Search agent by name or email"
            value={search}
            maxLength={100}
            disabled={mutation.isPending}
            onChange={(event) => {
              setSearch(event.target.value);
              setSelectedAgentId("");
            }}
            className="w-full rounded-md border border-border p-2"
          />

          <select
            aria-label="Select support agent"
            value={selectedAgentId}
            disabled={!agentsQuery.isSuccess || mutation.isPending}
            onChange={(event) => setSelectedAgentId(event.target.value)}
            className="w-full rounded-md border border-border p-2"
          >
            <option value="">Select active agent</option>

            {agentsQuery.data?.data
              .filter((agent) => agent.id !== ticket.assignedAgentId)
              .map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name} — {agent.email}
                </option>
              ))}
          </select>

          {agentsQuery.isPending && <p>Loading agents...</p>}

          {agentsQuery.isError && (
            <p className="text-danger">{agentsQuery.error.message}</p>
          )}

          {agentsQuery.data && agentsQuery.data.meta.totalPages > 1 && (
            <p className="text-xs text-muted">
              Search to find more active agents.
            </p>
          )}

          <Button
            type="button"
            disabled={!canAssign}
            onClick={() =>
              mutation.mutate(selectedAgentId, {
                onSuccess: () => setSelectedAgentId(""),
              })
            }
          >
            {mutation.isPending
              ? "Updating..."
              : ticket.assignedAgentId
                ? "Reassign Ticket"
                : "Assign Ticket"}
          </Button>

          {mutation.isError && (
            <p role="alert" className="text-sm text-danger">
              {mutation.error.message}
            </p>
          )}

          {mutation.isSuccess && (
            <p className="text-sm text-green-600">
              Assignment updated successfully.
            </p>
          )}
        </>
      )}
    </section>
  );
}
