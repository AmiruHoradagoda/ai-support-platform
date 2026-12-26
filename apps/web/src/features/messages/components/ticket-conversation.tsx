"use client";

import { LoadingState, ErrorState, EmptyState } from "@/components/ui/feedback";

import { RealtimeProvider, useRealtime } from "@/providers/realtime-provider";
import { useTicketMessages } from "../hooks/use-ticket-messages";
import { MessageBubble } from "./message-bubble";
import { MessageComposer } from "./message-composer";
import { useTicketRoom } from "../hooks/use-ticket-room";
import { useTicketRealtime } from "../hooks/use-ticket-realtime";
import { TicketMessage } from "../types";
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

  if (!query.data) {
    return query.isError ? (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    ) : (
      <LoadingState message="Loading messages..." />
    );
  }

  const uniqueMessages = new Map<string, TicketMessage>();

  for (const page of query.data.pages) {
    for (const message of page.data) {
      if (!uniqueMessages.has(message.id)) {
        uniqueMessages.set(message.id, message);
      }
    }
  }

  const messages = Array.from(uniqueMessages.values()).reverse();
  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">Conversation</h2>
      <p className="text-xs text-muted">
        {realtimeReady
          ? "Live updates connected"
          : "Live updates unavailable. Using periodic refresh."}
      </p>
      {query.hasNextPage && (
        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.fetchNextPage()}
          className="w-full text-sm text-primary disabled:opacity-50"
        >
          {query.isFetchingNextPage ? "Loading..." : "Load Older Messages"}
        </button>
      )}
      {query.isError && (
        <ErrorState
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      )}
      {messages.length === 0 && (
        <EmptyState
          title="No messages yet"
          description="Messages in this conversation will appear here."
        />
      )}
      <div className="space-y-3">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            isOwnMessage={message.author.id === userId}
          />
        ))}
        <hr className="border-border" />

        {canSend ? (
          <MessageComposer userId={userId} ticketId={ticketId} />
        ) : (
          <p className="text-sm text-muted">This conversation is read-only.</p>
        )}
      </div>
    </section>
  );
}
