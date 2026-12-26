"use client";

import { useState } from "react";
import { useSendMessage } from "../hooks/use-send-message";

type Props = {
  userId: string;
  ticketId: string;
};

const MAX_MESSAGE_LENGTH = 5000;

export function MessageComposer({ userId, ticketId }: Props) {
  const [message, setMessage] = useState("");

  const mutation = useSendMessage(userId, ticketId);

  const body = message.trim();

  const isValid = body.length > 0 && body.length <= MAX_MESSAGE_LENGTH;

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();

        if (!isValid || mutation.isPending) return;

        mutation.mutate(
          { body },
          {
            onSuccess: () => setMessage(""),
          },
        );
      }}
    >
      <textarea
        aria-label="Message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        disabled={mutation.isPending}
        maxLength={MAX_MESSAGE_LENGTH}
        placeholder="Write your message..."
        rows={4}
        className="w-full resize-y rounded-md border border-border bg-surface p-3"
      />

      {mutation.isError && (
        <p role="alert" className="text-sm text-danger">
          {mutation.error.message}
        </p>
      )}

      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">
          {message.length} / {MAX_MESSAGE_LENGTH}
        </span>

        <button
          type="submit"
          disabled={!isValid || mutation.isPending}
          className="rounded-md bg-primary px-4 py-2 text-white disabled:opacity-50"
        >
          {mutation.isPending ? "Sending..." : "Send Message"}
        </button>
      </div>
    </form>
  );
}
