import type { TicketDetails } from "../types";
import { TicketStatusBadge } from "./ticket-status-badge";

export function TicketDetailsCard({ ticket }: { ticket: TicketDetails }) {
  return (
    <article
      className="space-y-6 rounded-xl
      border border-border bg-surface p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{ticket.subject}</h1>

        <TicketStatusBadge status={ticket.status} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="text-sm text-muted">Category</p>
          <p className="font-medium">{ticket.category.replace(/_/g, " ")}</p>
        </div>

        <div>
          <p className="text-sm text-muted">Priority</p>
          <p className="font-medium">{ticket.priority}</p>
        </div>

        <div>
          <p className="text-sm text-muted">Created at</p>
          <p className="text-sm">
            {new Date(ticket.createdAt).toLocaleString()}
          </p>
        </div>

        <div>
          <p className="text-sm text-muted">Last updated</p>
          <p className="text-sm">
            {new Date(ticket.updatedAt).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="border-t border-border pt-5">
        <h2 className="mb-3 font-semibold">Description</h2>

        <p className="whitespace-pre-wrap wrap-break-word text-sm">
          {ticket.description}
        </p>
      </div>

      <p className="break-all text-xs text-muted">
        Ticket reference: {ticket.id}
      </p>
    </article>
  );
}
