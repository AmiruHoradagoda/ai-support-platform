"use client";

import { useRealtime } from "@/providers/realtime-provider";
import { useTicketMessages } from "../hooks/use-ticket-messages";
import { MessageBubble } from "./message-bubble";
import { MessageComposer } from "./message-composer";
import { useTicketRoom } from "../hooks/use-ticket-room";
type Props = {
  userId: string;
  ticketId: string;
  canSend: boolean;
};

export function TicketConversation({ userId, ticketId, canSend }: Props) {
  const query = useTicketMessages(userId, ticketId);
  const { status } = useRealtime();

  const roomStatus = useTicketRoom(ticketId);

  if (!query.data) {
    return (
      <p className="text-sm">
        {query.isError ? query.error.message : "Loading messages..."}
      </p>
    );
  }

  const messages = query.data.pages.flatMap((page) => page.data).reverse();
  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">Conversation</h2>
      <p className="text-xs text-muted">
        Realtime: {status}
        {" · "}
        Room: {roomStatus}
      </p>{" "}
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
        <p role="alert" className="text-sm text-danger">
          {query.error.message}
        </p>
      )}
      {messages.length === 0 && (
        <p className="text-sm text-muted">No messages yet.</p>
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
