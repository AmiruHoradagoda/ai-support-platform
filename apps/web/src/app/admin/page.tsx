"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { useAgents } from "@/features/staff/hooks/use-agents";
import { AgentTable } from "@/features/staff/components/agent-table";
import { AgentFilters } from "@/features/staff/components/agent-filters";
import { CreateAgentForm } from "@/features/staff/components/create-agent-form";

import type { AgentListParams } from "@/features/staff/types";

export default function AdminPage() {
  const { data: user } = useCurrentUser();

  const userId = user?.role === "ADMIN" ? user.id : undefined;

  const [params, setParams] = useState<AgentListParams>({
    page: 1,
    limit: 10,
  });

  const query = useAgents(userId, params);

  if (!userId) return null;

  const total = query.data?.meta.total ?? 0;

  const totalPages = Math.max(1, query.data?.meta.totalPages ?? 1);

  return (
    <Stack spacing={3}>
      {/* Page heading */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
        }}
      >
        <Typography component="h1" variant="h5" sx={{ fontWeight: 600 }}>
          Support agents
        </Typography>

        <CreateAgentForm userId={userId} />
      </Stack>

      {/* Agent management table */}
      <Paper
        variant="outlined"
        sx={{
          minWidth: 0,
          overflow: "hidden",
        }}
      >
        <Stack spacing={2} sx={{ p: 2 }}>
          <AgentFilters params={params} onApply={setParams} />

          {query.isSuccess && (
            <Typography variant="caption" color="text.secondary">
              {total} matching {total === 1 ? "agent" : "agents"}
            </Typography>
          )}
        </Stack>

        <Divider />

        {query.isPending ? (
          <Stack
            direction="row"
            spacing={1.5}
            role="status"
            sx={{ p: 5, alignItems: "center", justifyContent: "center" }}
          >
            <CircularProgress size={20} />

            <Typography variant="body2" color="text.secondary">
              Loading agents...
            </Typography>
          </Stack>
        ) : query.isError ? (
          <Stack spacing={2} sx={{ p: 2 }}>
            <Alert severity="error">{query.error.message}</Alert>

            <Button
              size="small"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </Stack>
        ) : query.data.data.length === 0 ? (
          <Box sx={{ p: 5, textAlign: "center" }}>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              No agents found
            </Typography>
          </Box>
        ) : (
          <AgentTable agents={query.data.data} userId={userId} />
        )}

        {/* Pagination */}
        {(params.page > 1 || totalPages > 1) && (
          <>
            <Divider />

            <Stack
              direction="row"
              sx={{
                p: 1.5,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Button
                size="small"
                disabled={params.page <= 1}
                onClick={() =>
                  setParams((prev) => ({
                    ...prev,
                    page: prev.page - 1,
                  }))
                }
              >
                Previous
              </Button>

              <Typography variant="caption" color="text.secondary">
                {query.data
                  ? `Page ${params.page} of ${totalPages}`
                  : `Page ${params.page}`}
              </Typography>

              <Button
                size="small"
                disabled={
                  query.isFetching || !query.data || params.page >= totalPages
                }
                onClick={() =>
                  setParams((prev) => ({
                    ...prev,
                    page: prev.page + 1,
                  }))
                }
              >
                Next
              </Button>
            </Stack>
          </>
        )}
      </Paper>
    </Stack>
  );
}
