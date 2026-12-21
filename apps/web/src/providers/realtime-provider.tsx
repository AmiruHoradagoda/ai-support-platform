"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";

import { createSupportSocket, type SupportSocket } from "@/lib/realtime/socket";

type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

type RealtimeContextValue = {
  socket: SupportSocket;
  status: ConnectionStatus;
};

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const [socket] = useState(createSupportSocket);

  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    function handleConnect() {
      setStatus("connected");
    }

    function handleDisconnect() {
      setStatus("disconnected");
    }

    function handleConnectError() {
      setStatus("error");
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);

      socket.disconnect();
    };
  }, [socket]);

  return (
    <RealtimeContext.Provider value={{ socket, status }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const context = useContext(RealtimeContext);

  if (!context) {
    throw new Error("useRealtime must be used within RealtimeProvider");
  }

  return context;
}
