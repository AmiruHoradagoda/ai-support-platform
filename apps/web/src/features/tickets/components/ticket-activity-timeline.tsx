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

import { useTicketActivities } from "../hooks/use-ticket-activities";

import {
  formatActivityAction,
  getActivityDetails,
} from "../utils/activity-formatters";

type Props = {
  userId: string;
  ticketId: string;
};

const PAGE_SIZE = 10;

export function TicketActivityTimeline({ userId, ticketId }: Props) {
  const [page, setPage] = useState(1);

  const query = useTicketActivities(userId, ticketId, page, PAGE_SIZE);

  const activities = query.data?.data ?? [];

  const totalPages = Math.max(1, query.data?.meta.totalPages ?? 1);

  return (
    <Paper variant="outlined">
      {/* Header */}
      <Box sx={{ px: 2, py: 1.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Ticket activity
        </Typography>
      </Box>

      <Divider />

      {/* Activity content */}
      <Box sx={{ p: 2 }}>
        {query.isPending ? (
          <Stack
            direction="row"
            spacing={1.5}
            role="status"
            sx={{ alignItems: "center" }}
          >
            <CircularProgress size={16} />

            <Typography variant="body2" color="text.secondary">
              Loading activities...
            </Typography>
          </Stack>
        ) : query.isError ? (
          <Stack spacing={1}>
            <Alert severity="error">{query.error.message}</Alert>

            <Button
              size="small"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              Retry
            </Button>
          </Stack>
        ) : activities.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No activities found.
          </Typography>
        ) : (
          <Box
            component="ol"
            sx={{
              m: 0,
              p: 0,
              listStyle: "none",
            }}
          >
            {activities.map((activity, index) => {
              const isLast = index === activities.length - 1;

              const details = getActivityDetails(activity);

              return (
                <Box
                  component="li"
                  key={activity.id}
                  sx={{
                    position: "relative",
                    pl: 2.5,
                    pb: isLast ? 0 : 2.5,

                    "&::before": {
                      content: '""',
                      display: isLast ? "none" : "block",
                      position: "absolute",
                      left: "4px",
                      top: "9px",
                      bottom: "-9px",
                      width: "1px",
                      bgcolor: "divider",
                    },

                    "&::after": {
                      content: '""',
                      position: "absolute",
                      left: 0,
                      top: "5px",
                      width: 9,
                      height: 9,
                      borderRadius: "50%",
                      bgcolor: "background.paper",
                      border: "2px solid",
                      borderColor: "primary.main",
                    },
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {formatActivityAction(activity.action)}
                  </Typography>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mt: 0.25 }}
                  >
                    {activity.actor?.name ?? "System"}
                    {" · "}
                    {new Date(activity.createdAt).toLocaleString()}
                  </Typography>

                  {details.length > 0 && (
                    <Stack
                      spacing={0.5}
                      sx={{
                        mt: 1,
                        p: 1,
                        borderRadius: 1,
                        bgcolor: "background.default",
                      }}
                    >
                      {details.map((detail) => (
                        <Typography
                          key={detail}
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            overflowWrap: "anywhere",
                          }}
                        >
                          {detail}
                        </Typography>
                      ))}
                    </Stack>
                  )}
                </Box>
              );
            })}
          </Box>
        )}
      </Box>

      {/* Pagination */}
      {(page > 1 || totalPages > 1) && (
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
              disabled={page <= 1}
              onClick={() => setPage((prev) => prev - 1)}
            >
              Previous
            </Button>

            <Typography variant="caption" color="text.secondary">
              {query.data ? `Page ${page} of ${totalPages}` : `Page ${page}`}
            </Typography>

            <Button
              size="small"
              disabled={query.isFetching || !query.data || page >= totalPages}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </Stack>
        </>
      )}
    </Paper>
  );
}
