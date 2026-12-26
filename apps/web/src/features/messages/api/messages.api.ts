import { apiFetch } from "@/lib/api/client";

import type {
  MessageListParams,
  MessagePage,
  SendMessageInput,
  SentMessage,
} from "../types";

export function listMessages(
  ticketId: string,
  params: MessageListParams = {},
  signal?: AbortSignal,
) {
  const query = new URLSearchParams();

  query.set("limit", String(params.limit ?? 20));

  if (params.cursor) {
    query.set("cursor", params.cursor);
  }

  return apiFetch<MessagePage>(
    `/tickets/${encodeURIComponent(ticketId)}/messages?${query.toString()}`,
    { signal },
  );
}

export function sendMessage(ticketId: string, input: SendMessageInput) {
  return apiFetch<SentMessage>(
    `/tickets/${encodeURIComponent(ticketId)}/messages`,
    {
      method: "POST",
      body: input,
    },
  );
}
