import Link from "next/link";

import type { TicketQueueItem } from "../types";
import { TicketStatusBadge } from "./ticket-status-badge";

type Props = {
  tickets: TicketQueueItem[];
};

export function TicketQueueTable({ tickets }: Props) {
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
                  href={`/agent/tickets/${ticket.id}`}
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
              </td>
            </tr>
          ))}
        </tbody>
      </table>

    </div>
  );
}
