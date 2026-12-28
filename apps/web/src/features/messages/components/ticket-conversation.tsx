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
  useMediaQuery,
} from "@mui/material";

import { RealtimeProvider, useRealtime } from "@/providers/realtime-provider";

import { useTicketMessages } from "../hooks/use-ticket-messages";
import { useTicketRoom } from "../hooks/use-ticket-room";
import { useTicketRealtime } from "../hooks/use-ticket-realtime";

import { useMessageHistoryScroll } from "../hooks/use-message-history-scroll";
import { AiReplyDraftHistoryDrawer } from "@/features/ai/components/ai-reply-draft-history-drawer";
import { MessageBubble } from "./message-bubble";
import { MessageComposer } from "./message-composer";
import { RealtimeStatus } from "./realtime-status";

import type { TicketMessage } from "../types";
import { ConversationComposer } from "./conversation-composer";

type Props = {
  userId: string;
  ticketId: string;
  canSend: boolean;
  workspaceMode?: boolean;
  canUseAi?: boolean;
  canViewAiHistory?: boolean;
};

export function TicketConversation(props: Props) {
  return (
    <RealtimeProvider key={`${props.userId}:${props.ticketId}`}>
      <TicketConversationContent {...props} />
    </RealtimeProvider>
  );
}

function TicketConversationContent({
  userId,
  ticketId,
  canSend,
  workspaceMode = false,
  canUseAi = false,
  canViewAiHistory = false,
}: Props) {
  const isDesktop = useMediaQuery("(min-width: 80rem)");

  const isWorkspaceScroll = workspaceMode && isDesktop;

  const { status } = useRealtime();

  useTicketRealtime(userId, ticketId);

  const roomStatus = useTicketRoom(userId, ticketId);

  const realtimeReady = status === "connected" && roomStatus === "joined";

  const realtimeConnecting =
    status === "connecting" ||
    (status === "connected" && roomStatus === "joining");

  const query = useTicketMessages(userId, ticketId, realtimeReady);

  const uniqueMessages = new Map<string, TicketMessage>();

  for (const page of query.data?.pages ?? []) {
    for (const message of page.data) {
      if (!uniqueMessages.has(message.id)) {
        uniqueMessages.set(message.id, message);
      }
    }
  }

  const messages = Array.from(uniqueMessages.values()).reverse();

  const { historyRef, handleScroll, scrollToLatest } = useMessageHistoryScroll({
    enabled: isWorkspaceScroll,
    ready: Boolean(query.data),
    oldestId: messages[0]?.id ?? null,
    latestId: messages[messages.length - 1]?.id ?? null,
  });

  return (
    <Paper
      component="section"
      aria-label="Ticket conversation"
      variant="outlined"
      sx={{
        minWidth: 0,
        overflow: "hidden",
      }}
    >
      {/* Conversation header */}
      <Stack
        direction="row"
        spacing={1}
        sx={{
          px: 2,
          py: 1.5,
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Conversation
        </Typography>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: "center", flexWrap: "wrap" }}
        >
          <RealtimeStatus
            connected={realtimeReady}
            connecting={realtimeConnecting}
          />
          {canViewAiHistory && (
            <AiReplyDraftHistoryDrawer
              userId={userId}
              ticketId={ticketId}
              canManage={canSend && canUseAi}
            />
          )}
          {isWorkspaceScroll && messages.length > 0 && (
            <Button
              size="small"
              onClick={scrollToLatest}
              aria-label="Scroll to latest message"
            >
              Latest
            </Button>
          )}
        </Stack>
      </Stack>

      <Divider />

      {/* Scrollable message history */}
      <Box
        ref={historyRef}
        onScroll={handleScroll}
        role="region"
        aria-label="Message history"
        tabIndex={isWorkspaceScroll ? 0 : undefined}
        sx={{
          p: { xs: 1.5, sm: 2 },
          minHeight: 180,

          ...(isWorkspaceScroll && {
            maxHeight: "clamp(180px, calc(100dvh - 25rem), 560px)",

            overflowY: "auto",
            overscrollBehavior: "contain",
            overflowAnchor: "none",
          }),

          "&:focus-visible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: "-2px",
          },
        }}
      >
        {query.isError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {query.error.message}
          </Alert>
        )}

        {!query.data && query.isError && (
          <Button size="small" onClick={() => void query.refetch()}>
            Retry
          </Button>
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

        {query.hasNextPage && (
          <Box sx={{ textAlign: "center", mb: 2 }}>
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
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ py: 4, textAlign: "center" }}
          >
            No messages yet.
          </Typography>
        )}

        <Stack spacing={2.5}>
          {messages.map((message) => (
            <Box key={message.id} data-message-id={message.id}>
              <MessageBubble
                message={message}
                isOwnMessage={message.author.id === userId}
              />
            </Box>
          ))}
        </Stack>
      </Box>

      {/* Composer is outside the scroll region */}
      {query.data && (
        <>
          <Divider />

          <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
            {canSend ? (
              canUseAi ? (
                <ConversationComposer userId={userId} ticketId={ticketId} />
              ) : (
                <MessageComposer userId={userId} ticketId={ticketId} />
              )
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
