"use client";

import { useId, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  ListItemButton,
  Stack,
  Typography,
} from "@mui/material";

import { useAiSuggestions } from "../hooks/use-ai-suggestions";
import { replyDraftOutputSchema } from "../schemas/ai-output.schema";
import { ReplyDraftCard } from "./reply-draft-card";

type Props = {
  userId: string;
  ticketId: string;
  canManage: boolean;
};

export function AiReplyDraftHistoryDrawer(props: Props) {
  const [open, setOpen] = useState(false);
  const titleId = useId();

  return (
    <>
      <Button size="small" variant="outlined" onClick={() => setOpen(true)}>
        Draft history
      </Button>

      <Drawer
        anchor="right"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-modal": true,
            "aria-labelledby": titleId,
            sx: {
              width: { xs: "100%", sm: 460 },
              maxWidth: "100vw",
            },
          },
        }}
      >
        <Stack
          direction="row"
          sx={{ p: 2, alignItems: "center", justifyContent: "space-between" }}
        >
          <Typography id={titleId} variant="h6">
            AI Draft History
          </Typography>

          <Button size="small" onClick={() => setOpen(false)}>
            Close
          </Button>
        </Stack>

        <Divider />

        {open && <DraftHistoryContent {...props} />}
      </Drawer>
    </>
  );
}

function DraftHistoryContent({ userId, ticketId, canManage }: Props) {
  const [page, setPage] = useState(1);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  const query = useAiSuggestions(userId, ticketId, "REPLY_DRAFT", page);

  function changePage(nextPage: number) {
    setExpandedId(null);
    setPage(nextPage);
  }

  return (
    <Stack sx={{ flex: 1, minHeight: 0 }}>
      {/* Scrollable history */}
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          p: 2,
        }}
      >
        {query.isPending && <CircularProgress size={24} />}

        {query.isError && (
          <Alert
            severity="error"
            action={<Button onClick={() => void query.refetch()}>Retry</Button>}
          >
            Unable to load draft history.
          </Alert>
        )}

        {query.isSuccess && query.data.data.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No reply drafts available.
          </Typography>
        )}

        {query.isSuccess &&
          query.data.data.map((suggestion) => {
            const expanded = expandedId === suggestion.id;

            const result = replyDraftOutputSchema.safeParse(
              suggestion.reviewedResult ?? suggestion.structuredResult,
            );

            return (
              <Box key={suggestion.id}>
                <ListItemButton
                  selected={expanded}
                  aria-expanded={expanded}
                  onClick={() => setExpandedId(expanded ? null : suggestion.id)}
                  sx={{
                    borderRadius: 1,
                    py: 1.5,
                  }}
                >
                  <Stack spacing={1} sx={{ width: "100%", minWidth: 0 }}>
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <Chip
                        size="small"
                        variant="outlined"
                        label={
                          suggestion.sentMessage
                            ? "SENT"
                            : suggestion.reviewStatus
                        }
                        color={
                          suggestion.sentMessage
                            ? "success"
                            : suggestion.reviewStatus === "PENDING"
                              ? "warning"
                              : suggestion.reviewStatus === "REJECTED"
                                ? "error"
                                : "default"
                        }
                      />

                      <Typography variant="caption" color="text.secondary">
                        {expanded ? "Hide" : "View draft"}
                      </Typography>
                    </Stack>

                    <Typography variant="caption" color="text.secondary">
                      {new Date(suggestion.createdAt).toLocaleString()}
                    </Typography>

                    {!expanded && (
                      <Typography variant="body2" noWrap>
                        {result.success ? result.data.draft : "Invalid draft"}
                      </Typography>
                    )}
                  </Stack>
                </ListItemButton>

                {expanded && (
                  <ReplyDraftCard
                    key={suggestion.id}
                    suggestion={suggestion}
                    userId={userId}
                    ticketId={ticketId}
                    canManage={canManage && query.isSuccess}
                  />
                )}

                <Divider sx={{ my: 1 }} />
              </Box>
            );
          })}
      </Box>

      <Divider />

      {/* Pagination footer */}
      <Stack
        direction="row"
        sx={{ p: 2, alignItems: "center", justifyContent: "space-between" }}
      >
        <Button
          size="small"
          disabled={page <= 1 || query.isFetching}
          onClick={() => changePage(page - 1)}
        >
          Previous
        </Button>

        <Typography variant="body2">Page {page}</Typography>

        <Button
          size="small"
          disabled={!query.data?.meta.hasMore || query.isFetching}
          onClick={() => changePage(page + 1)}
        >
          Next
        </Button>
      </Stack>
    </Stack>
  );
}
