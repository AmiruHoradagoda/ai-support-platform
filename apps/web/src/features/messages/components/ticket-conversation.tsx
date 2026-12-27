"use client";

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

import { RealtimeProvider, useRealtime } from "@/providers/realtime-provider";

import { useTicketMessages } from "../hooks/use-ticket-messages";
import { useTicketRoom } from "../hooks/use-ticket-room";
import { useTicketRealtime } from "../hooks/use-ticket-realtime";

import { MessageBubble } from "./message-bubble";
import { MessageComposer } from "./message-composer";

import type { TicketMessage } from "../types";
import { RealtimeStatus } from "./realtime-status";

type Props = {
  userId: string;
  ticketId: string;
  canSend: boolean;
};

export function TicketConversation(props: Props) {
  return (
    <RealtimeProvider key={`${props.userId}:${props.ticketId}`}>
      <TicketConversationContent {...props} />
    </RealtimeProvider>
  );
}

function TicketConversationContent({ userId, ticketId, canSend }: Props) {
  const { status } = useRealtime();

  useTicketRealtime(userId, ticketId);

  const roomStatus = useTicketRoom(userId, ticketId);

  const realtimeReady = status === "connected" && roomStatus === "joined";

  const query = useTicketMessages(userId, ticketId, realtimeReady);

  const uniqueMessages = new Map<string, TicketMessage>();

  const realtimeConnecting =
    status === "connecting" ||
    (status === "connected" && roomStatus === "joining");
  for (const page of query.data?.pages ?? []) {
    for (const message of page.data) {
      if (!uniqueMessages.has(message.id)) {
        uniqueMessages.set(message.id, message);
      }
    }
  }

  const messages = Array.from(uniqueMessages.values()).reverse();

  return (
    <Paper
      component="section"
      aria-label="Ticket conversation"
      variant="outlined"
      sx={{ overflow: "hidden" }}
    >
      {/* Header */}
      <Box sx={{ px: 2.5, py: 2 }}>
        <Stack
          direction="row"
          spacing={2}
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Conversation
          </Typography>

          <RealtimeStatus
            connected={realtimeReady}
            connecting={realtimeConnecting}
          />
        </Stack>
      </Box>

      <Divider />

      {/* Message history */}
      <Box
        sx={{
          p: { xs: 1.5, sm: 2.5 },
          minHeight: 180,
        }}
      >
        {query.isError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {query.error.message}
          </Alert>
        )}

        {query.isPending && (
          <Stack
            direction="row"
            spacing={1.5}
            role="status"
            sx={{ py: 4, alignItems: "center", justifyContent: "center" }}
          >
            <CircularProgress size={20} />

            <Typography variant="body2" color="text.secondary">
              Loading messages...
            </Typography>
          </Stack>
        )}

        {!query.data && query.isError && (
          <Button size="small" onClick={() => void query.refetch()}>
            Retry
          </Button>
        )}

        {query.hasNextPage && (
          <Box sx={{ textAlign: "center", mb: 3 }}>
            <Button
              size="small"
              disabled={query.isFetching}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchingNextPage ? "Loading..." : "Load older messages"}
            </Button>
          </Box>
        )}

        {query.data && messages.length === 0 && (
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Typography variant="body2" color="text.secondary">
              No messages yet.
            </Typography>
          </Box>
        )}

        <Stack spacing={2.5}>
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isOwnMessage={message.author.id === userId}
            />
          ))}
        </Stack>
      </Box>

      {/* Composer */}
      {query.data && (
        <>
          <Divider />

          <Box sx={{ p: { xs: 1.5, sm: 2.5 } }}>
            {canSend ? (
              <MessageComposer userId={userId} ticketId={ticketId} />
            ) : (
              <Typography variant="body2" color="text.secondary">
                This conversation is read-only.
              </Typography>
            )}
          </Box>
        </>
      )}
    </Paper>
  );
}
