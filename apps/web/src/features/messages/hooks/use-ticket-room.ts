"use client";

import { useEffect, useState } from "react";
import { useRealtime } from "@/providers/realtime-provider";
import { useQueryClient } from "@tanstack/react-query";

import { messageKeys } from "../query-keys";
import { ticketKeys } from "@/features/tickets/query-keys";
type RoomStatus = "joining" | "joined" | "disconnected" | "error";

export function useTicketRoom(userId: string, ticketId: string) {
  const { socket } = useRealtime();
  const queryClient = useQueryClient();
  const [roomStatus, setRoomStatus] = useState<RoomStatus>("joining");

  useEffect(() => {
    let active = true;
    let joinAttempt = 0;

    function joinRoom() {
      if (!socket.connected) return;

      const attempt = ++joinAttempt;

      socket
        .timeout(5000)
        .emit("ticket.join", { ticketId }, (error, response) => {
          if (!active || attempt !== joinAttempt) {
            return;
          }

          if (
            error ||
            response?.status !== "joined" ||
            response.ticketId !== ticketId
          ) {
            setRoomStatus("error");
            return;
          }

          setRoomStatus("joined");
        });
    }
    void queryClient.invalidateQueries({
      queryKey: messageKeys.ticket(userId, ticketId),
    });

    void queryClient.invalidateQueries({
      queryKey: ticketKeys.all(userId),
    });
    function handleConnect() {
      setRoomStatus("joining");
      joinRoom();
    }

    function handleDisconnect() {
      joinAttempt++;
      setRoomStatus("disconnected");
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    if (socket.connected) {
      joinRoom();
    }

    return () => {
      active = false;

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);

      if (socket.connected) {
        socket.timeout(5000).emit("ticket.leave", { ticketId }, () => {});
      }
    };
  }, [socket, userId, ticketId, queryClient]);

  return roomStatus;
}
