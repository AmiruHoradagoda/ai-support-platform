import Link from "next/link";

import type { TicketQueueItem } from "../types";
import { TicketStatusBadge } from "./ticket-status-badge";

type Props = {
  tickets: TicketQueueItem[];
  workspace?: "agent" | "admin";
  onClaim?: (ticketId: string) => void;
  claimingTicketId?: string;
};
export function TicketQueueTable({
  tickets,
  onClaim,
  workspace = "agent",
  claimingTicketId,
}: Props) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-background">
          <tr>
            <th className="p-4">Subject</th>
            <th className="p-4">Customer</th>
            <th className="p-4">Status</th>
            <th className="p-4">Priority</th>
            <th className="p-4">Category</th>
            <th className="p-4">Assigned Agent</th>
            {onClaim && <th className="p-4">Actions</th>}{" "}
          </tr>
        </thead>

        <tbody>
          {tickets.map((ticket) => (
            <tr
              key={ticket.id}
              className="border-b border-border last:border-0"
            >
              <td className="p-4 font-medium">
                <Link
                  href={`/${workspace}/tickets/${ticket.id}`}
                  className="text-primary hover:underline"
                >
                  {ticket.subject}
                </Link>
              </td>

              <td className="p-4">{ticket.customer.name}</td>

              <td className="p-4">
                <TicketStatusBadge status={ticket.status} />
              </td>

              <td className="p-4">{ticket.priority}</td>

              <td className="p-4">{ticket.category.replace(/_/g, " ")}</td>

              <td className="p-4">
                {ticket.assignedAgent?.name ?? "Unassigned"}

                {ticket.assignedAgent?.active === false && (
                  <p className="text-xs text-danger">Inactive agent</p>
                )}
              </td>
              {onClaim && (
                <td className="p-4">
                  {!ticket.assignedAgent && ticket.status !== "CLOSED" && (
                    <button
                      type="button"
                      disabled={claimingTicketId !== undefined}
                      onClick={() => onClaim?.(ticket.id)}
                      className="rounded-md bg-primary px-3 py-2 text-white disabled:opacity-50"
                    >
                      {claimingTicketId === ticket.id ? "Claiming..." : "Claim"}
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
