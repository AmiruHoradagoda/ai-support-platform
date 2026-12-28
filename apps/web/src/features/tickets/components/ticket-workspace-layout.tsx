import { Children, type ReactNode } from "react";

import Box from "@mui/material/Box";

import { TicketWorkspaceHeader } from "./ticket-workspace-header";

import type { TicketDetails } from "../types";

type Props = {
  ticket: TicketDetails;
  children: ReactNode;
};

export function TicketWorkspaceLayout({ ticket, children }: Props) {
  const [conversation, sidebar] = Children.toArray(children);

  return (
    <div className="min-w-0 space-y-4">
      <TicketWorkspaceHeader key={ticket.id} ticket={ticket} />

      <Box
        sx={{
          display: "grid",
          minWidth: 0,
          gridTemplateColumns: "1fr",
          gap: "1rem",
          alignItems: "start",
          "@media (min-width: 80rem)": {
            gridTemplateColumns: "minmax(0, 1fr) 360px",
            alignItems: "stretch",
          },
        }}
      >
        <Box sx={{ minWidth: 0 }}>{conversation}</Box>
        <Box
          sx={{
            minWidth: 0,
            minHeight: 0,
            "@media (min-width: 80rem)": {
              display: "flex",
              flexDirection: "column",
              contain: "size",
              overflowY: "auto",
            },
          }}
        >
          {sidebar}
        </Box>
      </Box>
    </div>
  );
}
