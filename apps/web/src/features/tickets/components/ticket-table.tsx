import Link from "next/link";
import type { TicketSummary } from "../types";
import { TicketStatusBadge } from "./ticket-status-badge";

type TicketTableProps = {
  tickets: TicketSummary[];
};

export function TicketTable({ tickets }: TicketTableProps) {
  return (
    <div
      className="overflow-x-auto rounded-xl
      border border-border bg-surface"
    >
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-slate-50">
          <tr>
            <th className="p-4">Subject</th>
            <th className="p-4">Status</th>
            <th className="p-4">Priority</th>
            <th className="p-4">Category</th>
            <th className="p-4">Created</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {tickets.map((ticket) => (
            <tr key={ticket.id} className="hover:bg-slate-50">
              <td className="p-4 font-medium">
                <Link
                  href={`/customer/tickets/${ticket.id}`}
                  className="text-primary hover:underline"
                >
                  {ticket.subject}
                </Link>
              </td>

              <td className="p-4">
                <TicketStatusBadge status={ticket.status} />
              </td>

              <td className="p-4">{ticket.priority}</td>

              <td className="p-4">{ticket.category.replace(/_/g, " ")}</td>

              <td className="whitespace-nowrap p-4 text-muted">
                {new Date(ticket.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
