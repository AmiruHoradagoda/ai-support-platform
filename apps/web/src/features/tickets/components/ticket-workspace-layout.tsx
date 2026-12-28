import type { ReactNode } from "react";

import { TicketWorkspaceHeader } from "./ticket-workspace-header";

import type { TicketDetails } from "../types";

type Props = {
  ticket: TicketDetails;
  children: ReactNode;
};

export function TicketWorkspaceLayout({ ticket, children }: Props) {
  return (
    <div className="min-w-0 space-y-4">
      <TicketWorkspaceHeader key={ticket.id} ticket={ticket} />

      <div
        className="
          grid min-w-0 grid-cols-1
          items-start gap-4
          xl:grid-cols-[minmax(0,1fr)_360px]
        "
      >
        {children}
      </div>
    </div>
  );
}
