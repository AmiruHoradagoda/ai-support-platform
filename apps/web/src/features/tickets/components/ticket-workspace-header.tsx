"use client";

import { useId, useState } from "react";

import { Box, Button, Divider, Paper, Stack, Typography } from "@mui/material";

import { TicketStatusBadge } from "./ticket-status-badge";

import type { TicketDetails } from "../types";

type Props = {
  ticket: TicketDetails;
};

export function TicketWorkspaceHeader({ ticket }: Props) {
  const [expanded, setExpanded] = useState(false);

  const detailsId = useId();

  const isHighPriority =
    ticket.priority === "HIGH" || ticket.priority === "URGENT";

  const formattedCategory = ticket.category
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());

  const formattedPriority = ticket.priority
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());

  return (
    <Paper component="section" variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={1.5}>
        {/* Subject and status */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          sx={{
            justifyContent: "space-between",
            alignItems: {
              xs: "flex-start",
              sm: "center",
            },
          }}
        >
          <Typography
            component="h1"
            variant="h6"
            sx={{ fontWeight: 600, overflowWrap: "anywhere" }}
          >
            {ticket.subject}
          </Typography>

          <TicketStatusBadge status={ticket.status} />
        </Stack>

        {/* Classification */}
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: "center", flexWrap: "wrap" }}
        >
          <Typography variant="body2" color="text.secondary">
            {formattedCategory}
          </Typography>

          <Typography
            variant="body2"
            color={isHighPriority ? "error.main" : "text.secondary"}
            sx={{ fontWeight: 500 }}
          >
            {formattedPriority} priority
          </Typography>
        </Stack>

        <Divider />

        {/* Collapsed description preview */}
        {!expanded && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              overflowWrap: "anywhere",
              whiteSpace: "pre-wrap",
            }}
          >
            {ticket.description}
          </Typography>
        )}

        {/* Expanded details */}
        <div id={detailsId} hidden={!expanded}>
          <Stack spacing={2}>
            <Typography
              variant="body2"
              sx={{
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                lineHeight: 1.7,
              }}
            >
              {ticket.description}
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "1fr 1fr",
                },
                gap: 2,
              }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Created at
                </Typography>

                <Typography variant="body2">
                  {new Date(ticket.createdAt).toLocaleString()}
                </Typography>
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Last updated
                </Typography>

                <Typography variant="body2">
                  {new Date(ticket.updatedAt).toLocaleString()}
                </Typography>
              </Box>
            </Box>
          </Stack>
        </div>

        {/* Expand / collapse */}
        <Box>
          <Button
            size="small"
            aria-expanded={expanded}
            aria-controls={detailsId}
            onClick={() => setExpanded((previous) => !previous)}
          >
            {expanded ? "Hide details" : "View full details"}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
