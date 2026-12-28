"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useDebouncedCallback } from "@/hooks/use-debounced-callback";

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

  const [debouncedSearch, setDebouncedSearch] = useState("");

  const { schedule, cancel } = useDebouncedCallback<string>((value) => {
    setDebouncedSearch(value.trim());
  }, 400);

  const isClosed = ticket.status === "CLOSED";

  const agentsQuery = useAgents(isClosed ? undefined : userId, {
    page: 1,
    limit: 100,
    active: true,
    search: debouncedSearch || undefined,
  });

  const mutation = useAssignTicket(userId, ticket.id);

  const agents =
    agentsQuery.data?.data.filter(
      (agent) => agent.id !== ticket.assignedAgentId,
    ) ?? [];

  const selectedAgent = agents.find((agent) => agent.id === selectedAgentId);

  const isSearching =
    search.trim() !== debouncedSearch || agentsQuery.isFetching;

  const canAssign =
    !isClosed &&
    !isSearching &&
    agentsQuery.isSuccess &&
    Boolean(selectedAgent?.active) &&
    !mutation.isPending;

  return (
    <Paper variant="outlined">
      {/* Header */}
      <Box sx={{ px: 2, py: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Assignment
        </Typography>
      </Box>

      <Divider />

      <Stack spacing={1.5} sx={{ p: 2 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              bgcolor: ticket.assignedAgentId
                ? "success.main"
                : "text.disabled",
            }}
          />

          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {ticket.assignedAgentId ? "Currently assigned" : "Unassigned"}
          </Typography>
        </Stack>

        {isClosed ? (
          <Typography variant="caption" color="text.secondary">
            Closed tickets cannot be reassigned.
          </Typography>
        ) : (
          <>
            <TextField
              size="small"
              fullWidth
              placeholder="Search name or email"
              value={search}
              disabled={mutation.isPending}
              onChange={(event) => {
                const value = event.target.value;

                setSearch(value);
                setSelectedAgentId("");
                mutation.reset();

                if (!value.trim()) {
                  cancel();
                  setDebouncedSearch("");
                } else {
                  schedule(value);
                }
              }}
              slotProps={{
                htmlInput: {
                  maxLength: 100,
                  "aria-label": "Search active agents",
                },
              }}
            />

            <TextField
              select
              size="small"
              fullWidth
              label="Support agent"
              value={selectedAgent?.id ?? ""}
              disabled={
                isSearching || !agentsQuery.isSuccess || mutation.isPending
              }
              onChange={(event) => {
                setSelectedAgentId(event.target.value);

                mutation.reset();
              }}
            >
              <MenuItem value="">Select active agent</MenuItem>

              {agents.map((agent) => (
                <MenuItem
                  key={agent.id}
                  value={agent.id}
                  sx={{ whiteSpace: "normal" }}
                >
                  {agent.name} — {agent.email}
                </MenuItem>
              ))}
            </TextField>

            {(agentsQuery.isPending || isSearching) && (
              <Stack
                direction="row"
                spacing={1}
                role="status"
                sx={{ alignItems: "center" }}
              >
                <CircularProgress size={14} />

                <Typography variant="caption" color="text.secondary">
                  Searching agents...
                </Typography>
              </Stack>
            )}

            {agentsQuery.isError && (
              <Alert severity="error">{agentsQuery.error.message}</Alert>
            )}

            {agentsQuery.isSuccess && !isSearching && agents.length === 0 && (
              <Typography variant="caption" color="text.secondary">
                No eligible agents found.
              </Typography>
            )}

            {agentsQuery.data && agentsQuery.data.meta.totalPages > 1 && (
              <Typography variant="caption" color="text.secondary">
                Search to find more active agents.
              </Typography>
            )}

            <Button
              type="button"
              variant="contained"
              fullWidth
              disabled={!canAssign}
              onClick={() => {
                if (!canAssign || !selectedAgent) {
                  return;
                }

                mutation.mutate(selectedAgent.id, {
                  onSuccess: () => setSelectedAgentId(""),
                });
              }}
            >
              {mutation.isPending
                ? "Updating..."
                : ticket.assignedAgentId
                  ? "Reassign ticket"
                  : "Assign ticket"}
            </Button>

            {mutation.isError && (
              <Alert severity="error">{mutation.error.message}</Alert>
            )}

            {mutation.isSuccess && (
              <Alert severity="success">Assignment updated successfully.</Alert>
            )}
          </>
        )}
      </Stack>
    </Paper>
  );
}
