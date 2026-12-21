"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useRealtime } from "@/providers/realtime-provider";
import { ticketKeys } from "@/features/tickets/query-keys";

import type { TicketStatusChangedEvent } from "@/lib/realtime/types";
import type { SentMessage } from "../types";

import { messageKeys } from "../query-keys";

export function useTicketRealtime(userId: string, ticketId: string) {
  const { socket } = useRealtime();

  const queryClient = useQueryClient();

  useEffect(() => {
    function handleMessageCreated(message: SentMessage) {
      if (message.ticketId !== ticketId) return;

      void queryClient.invalidateQueries({
        queryKey: messageKeys.ticket(userId, ticketId),
      });

      void queryClient.invalidateQueries({
        queryKey: ticketKeys.activities(userId, ticketId),
      });
    }

    function handleStatusChanged(event: TicketStatusChangedEvent) {
      if (event.ticketId !== ticketId) return;

      void queryClient.invalidateQueries({
        queryKey: ticketKeys.all(userId),
      });
    }

    socket.on("message.created", handleMessageCreated);

    socket.on("ticket.status.changed", handleStatusChanged);

    return () => {
      socket.off("message.created", handleMessageCreated);

      socket.off("ticket.status.changed", handleStatusChanged);
    };
  }, [socket, userId, ticketId, queryClient]);
}
