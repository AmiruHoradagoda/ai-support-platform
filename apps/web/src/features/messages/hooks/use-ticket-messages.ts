"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { listMessages } from "../api/messages.api";
import { messageKeys } from "../query-keys";

export const MESSAGE_PAGE_SIZE = 20;

export function useTicketMessages(
  userId: string,
  ticketId: string,
  realtimeReady: boolean,
) {
  return useInfiniteQuery({
    queryKey: messageKeys.list(userId, ticketId, MESSAGE_PAGE_SIZE),
    refetchInterval: realtimeReady ? false : 15_000,
    queryFn: ({ pageParam, signal }) =>
      listMessages(
        ticketId,
        {
          limit: MESSAGE_PAGE_SIZE,
          cursor: pageParam,
        },
        signal,
      ),

    initialPageParam: null as string | null,

    getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,

    enabled: Boolean(userId && ticketId),
  });
}
